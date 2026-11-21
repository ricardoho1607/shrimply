const { isDeepStrictEqual } = require("node:util");
const { HttpsError } = require("firebase-functions/v2/https");
const admin = require("./firebaseAdmin");
const { onCall } = require("./shared/guardedCallable");
const { assertCompanyMemberForCallable } = require("./shared/companyAccess");
const { getFarmDateKey, normalizeFarmDateKey } = require("./shared/orsonDomain/farmDate");
const { monetaryValue } = require("./shared/orsonDomain/financeIntegrity");
const { buildInventoryExpense, financeSourceEntry, financeSyncDocumentId } = require("./shared/orsonDomain/financeSync");
const { canEditInventoryHistory, inventoryHistoryFields } = require("./shared/orsonDomain/inventoryHistoryEdit");

const invalid = message => new HttpsError("invalid-argument", message);
const unavailable = message => new HttpsError("failed-precondition", message);
const validItemId = value => typeof value === "string" && value.length > 0 && value.length <= 300 &&
  !value.includes("/") && value !== "." && value !== ".." && !/^__.*__$/.test(value);

function readEdit(data, timeZone) {
  const { kind, recordId, before, fields } = data;
  if (!["purchase", "usage"].includes(kind) || typeof recordId !== "string" || !recordId || recordId.length > 500 ||
    !before || !fields || ["quantity", "price", "date", "notes", "expiry"].some(key =>
      typeof before[key] !== "string" || typeof fields[key] !== "string")) {
    throw invalid("Choose a valid history record to edit.");
  }
  const { date, notes, expiry } = fields;
  const quantity = monetaryValue(fields.quantity);
  const price = monetaryValue(fields.price);
  if (quantity === null || quantity <= 0 || (kind === "purchase" && (price === null || price <= 0))) {
    throw invalid(kind === "purchase" ? "Enter a positive quantity and unit price." : "Enter a positive quantity.");
  }
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && normalizeFarmDateKey(value, timeZone) === value;
  if (!validDate(date) || date > getFarmDateKey(new Date(), timeZone)) {
    throw invalid("Choose a valid date on or before today.");
  }
  if (kind === "purchase" && expiry && !validDate(expiry)) throw invalid("Choose a valid expiry date.");
  if (notes.length > 2000) throw invalid("Keep notes to 2,000 characters or fewer.");
  return { kind, recordId, before, quantity, price, date, notes, expiry };
}

function revisedTotals(item, quantityDelta, costDelta) {
  const stock = monetaryValue(item.totalStock);
  const cost = monetaryValue(item.totalCost);
  if (stock === null || cost === null || stock < 0 || cost < 0) {
    throw unavailable("Current inventory stock or cost is invalid.");
  }
  const remainingStock = stock + quantityDelta;
  const remainingCost = cost + costDelta;
  const tolerance = 0.000001;
  if (!Number.isFinite(remainingStock) || !Number.isFinite(remainingCost) ||
      remainingStock < -tolerance || remainingCost < -tolerance ||
      (remainingStock <= 0 && remainingCost > tolerance) || (remainingStock > tolerance && remainingCost <= 0)) {
    throw unavailable("This change would leave inventory with insufficient stock or an invalid cost.");
  }
  return {
    totalStock: Math.max(0, remainingStock),
    totalCost: remainingStock <= 0 ? 0 : Math.max(0, remainingCost),
    ...(item.archived && remainingStock > 0 ? { archived: false } : {}),
  };
}

function editUsage(item, record, quantity) {
  const previousQuantity = Number(record.quantity);
  const delta = quantity - previousQuantity;
  if (delta === 0) return { totals: {}, costs: {} };
  const previousCost = monetaryValue(record.totalCost) ??
    (monetaryValue(record.unitPrice) === null ? null : previousQuantity * Number(record.unitPrice));
  if (previousCost === null || previousCost < 0) throw unavailable("The usage record is missing its original cost.");
  const stock = Number(item.totalStock);
  const extraUnitCost = delta > 0 ? Number(item.totalCost) / stock : previousCost / previousQuantity;
  if (!Number.isFinite(extraUnitCost) || (delta > 0 && extraUnitCost <= 0)) {
    throw unavailable("There is no priced stock available for the extra usage.");
  }
  const costDelta = delta * extraUnitCost;
  const totalCost = previousCost + costDelta;
  return {
    totals: revisedTotals(item, -delta, -costDelta),
    costs: { totalCost, unitPrice: totalCost / quantity },
  };
}

async function editInventoryHistory(request, db) {
  const { companyId, itemId, itemType } = request.data || {};
  const uid = request.auth?.uid;
  if (!validItemId(itemId) || !["feed", "additive"].includes(itemType)) throw invalid("Choose a valid inventory item.");
  const collection = itemType === "feed" ? "feeds" : "additives";

  await db.runTransaction(async transaction => {
    const company = await assertCompanyMemberForCallable(db, uid, companyId, "manageFeedInventory", { transaction });
    const { kind, recordId, before, quantity, price, date, notes, expiry } = readEdit(request.data, company.timeZone);
    const companyRef = db.collection("companies").doc(companyId);
    const ref = companyRef.collection(collection).doc(itemId);
    const item = (await transaction.get(ref)).data();
    if (!item) throw new HttpsError("not-found", "Inventory item not found.");
    const historyKey = kind === "purchase" ? "stockInHistory" : "usageHistory";
    const history = item[historyKey];
    if (!Array.isArray(history)) throw unavailable("Inventory history is missing or invalid.");
    const index = history.findIndex(row => row?.id === recordId);
    if (index === -1) throw new HttpsError("not-found", "History record not found.");
    const record = history[index];
    if (item.inventoryKind === "treatmentMix" || history.findLastIndex(row => row?.id === recordId) !== index ||
      !canEditInventoryHistory(kind, record)) {
      throw unavailable("This history record cannot be edited here.");
    }
    const current = inventoryHistoryFields(kind, record, company.timeZone);
    const desired = inventoryHistoryFields(kind, { quantity, price, date, notes, expiry }, company.timeZone);
    if (isDeepStrictEqual(current, desired)) return;
    if (!isDeepStrictEqual(current, before)) throw new HttpsError("aborted", "This history record changed. Reopen it and try again.");

    const dateChanged = date !== current.date;
    const notesChanged = notes !== current.notes;
    const next = { ...record, ...(dateChanged ? { date } : {}), quantity, notes };
    const timestamp = admin.firestore.FieldValue.serverTimestamp();
    let itemUpdate;
    if (kind === "purchase") {
      const itemName = item.feedName || item.additiveName || "Inventory";
      const nextExpense = buildInventoryExpense({
        ...next, expiry, price, itemId, itemName, type: itemType, sourceStockIndex: index, unit: record.unit || item.unit,
      });
      const expenseId = financeSyncDocumentId(nextExpense.reference);
      const expenseRef = companyRef.collection("expenses").doc(expenseId);
      const ledger = (await transaction.get(expenseRef)).data();
      const sourceEntry = item.financeEntries?.[expenseId];
      const previousCost = Number(record.quantity) * Number(record.price);
      const linkedEntryMatches = entry => entry && !entry.voided && entry.reference === nextExpense.reference &&
        normalizeFarmDateKey(entry.date, company.timeZone) === current.date && Math.abs(Number(entry.amount) - previousCost) < 0.01;
      if (!linkedEntryMatches(ledger) || !linkedEntryMatches(sourceEntry) || ledger.companyId !== companyId ||
        ledger.sourceKind !== "inventory" || ledger.sourceCollection !== collection || ledger.sourceId !== itemId ||
        ledger.sourceLineId !== recordId || ledger.sourceStockIndex !== index) {
        throw unavailable("The linked expense needs to be reconciled before editing this purchase.");
      }
      const quantityDelta = quantity - Number(record.quantity);
      const costDelta = nextExpense.amount - previousCost;
      const purchaseChanged = quantityDelta !== 0 || price !== Number(record.price) || dateChanged;
      if (purchaseChanged && item.supplierReturnHistory?.some(entry => entry.purchaseId === recordId)) {
        throw unavailable("The date, quantity and price are locked because this purchase has a supplier return.");
      }
      if (purchaseChanged && (ledger.paymentType !== "Unconfirmed" ||
        (ledger.settlements != null && (!Array.isArray(ledger.settlements) || ledger.settlements.length > 0)))) {
        throw unavailable("The date, quantity and price are locked because this purchase has been paid or confirmed.");
      }
      Object.assign(next, { price, ...(expiry !== current.expiry ? { expiry } : {}) });
      itemUpdate = {
        ...(quantityDelta || costDelta ? revisedTotals(item, quantityDelta, costDelta) : {}),
        ...(dateChanged || costDelta ? {
          financeEntries: { ...item.financeEntries, [expenseId]: { ...sourceEntry, ...financeSourceEntry(nextExpense) } },
        } : {}),
      };
      if (purchaseChanged || notesChanged) {
        transaction.update(expenseRef, {
          ...(dateChanged ? { date } : {}),
          ...(costDelta ? { amount: nextExpense.amount } : {}),
          ...(quantityDelta ? { item: nextExpense.item } : {}),
          ...(notesChanged ? { notes: nextExpense.notes } : {}),
          updatedAt: timestamp,
        });
      }
    } else {
      const { totals, costs } = editUsage(item, record, quantity);
      itemUpdate = totals;
      Object.assign(next, costs);
    }
    const updatedHistory = [...history];
    updatedHistory[index] = { ...next, editedAt: admin.firestore.Timestamp.now(), editedBy: uid };
    transaction.update(ref, { ...itemUpdate, [historyKey]: updatedHistory, lastUpdated: timestamp });
  });
  return { saved: true };
}

exports.updateInventoryHistory = onCall({ region: "us-central1" }, request => editInventoryHistory(request, admin.firestore()));
if (process.env.NODE_ENV === "test") exports.__test = { editInventoryHistory };
