const { isDeepStrictEqual } = require("node:util");
const { HttpsError } = require("firebase-functions/v2/https");
const admin = require("./firebaseAdmin");
const { onCall } = require("./shared/guardedCallable");
const { assertCompanyMemberForCallable } = require("./shared/companyAccess");
const { getFarmDateKey, normalizeFarmDateKey } = require("./shared/orsonDomain/farmDate");
const { monetaryValue, amountAfterSupplierReturns, appendSettlement } = require("./shared/orsonDomain/financeIntegrity");
const { buildInventoryExpense, buildSupplierReturnExpense, financeSyncDocumentId, supplierReturnCurrency } = require("./shared/orsonDomain/financeSync");

const invalid = message => new HttpsError("invalid-argument", message);
const unavailable = message => new HttpsError("failed-precondition", message);
const documentId = value => typeof value === "string" && value.length > 0 && value.length <= 300 &&
  !value.includes("/") && value !== "." && value !== ".." && !/^__.*__$/.test(value);
const epsilon = 0.000001;

function validateLine({ itemId, purchaseId, quantity, amount }) {
  if (![itemId, purchaseId].every(documentId) || !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(amount) || amount <= 0) {
    throw invalid("Choose a purchase and enter a valid return quantity and amount.");
  }
}

async function startReturn(transaction, db, uid, companyId, date, notes, fallbackCurrency) {
  const company = await assertCompanyMemberForCallable(db, uid, companyId, "manageFeedInventory", { transaction });
  if (typeof date !== "string" || normalizeFarmDateKey(date, company.timeZone) !== date ||
      date > getFarmDateKey(new Date(), company.timeZone)) {
    throw invalid("Choose a valid return date on or before today.");
  }
  const scale = 10 ** supplierReturnCurrency(company, fallbackCurrency).decimals;
  return {
    transaction, company, companyId, companyRef: db.collection("companies").doc(companyId),
    uid, date, notes: notes.trim(), scale, roundMoney: value => Math.round(value * scale) / scale,
  };
}

async function planReturn(context, item, line) {
  const { transaction, company, companyId, companyRef, uid, date, notes, scale, roundMoney } = context;
  const { itemId, purchaseId, operationId, quantity, amount, refundReceived } = line;
  if (!item || item.companyId !== companyId || item.inventoryKind === "feedMix") {
    throw unavailable("Choose a purchased feed item.");
  }

  if (!Number.isSafeInteger(Math.round(amount * scale)) || Math.abs(amount - roundMoney(amount)) > epsilon || roundMoney(amount) <= 0) {
    throw invalid("Enter a return amount using the farm currency's decimal places.");
  }

  const history = item.supplierReturnHistory || [];
  const previous = history.find(entry => entry.id === operationId);
  if (previous) {
    if (previous.createdBy === uid && previous.purchaseId === purchaseId && previous.date === date &&
        previous.quantity === quantity && previous.amount === amount && (previous.refundAmount > 0) === refundReceived && previous.notes === notes.trim()) {
      return null;
    }
    throw unavailable("That return was already saved. Open a new return to make another entry.");
  }

  const purchases = item.stockInHistory || [];
  const sourceStockIndex = purchases.findIndex(entry => entry.id === purchaseId);
  const purchase = purchases[sourceStockIndex];
  if (!purchase || purchase.voided || purchase.source === "treatmentMixProduction" ||
      purchases.findLastIndex(entry => entry.id === purchaseId) !== sourceStockIndex ||
      !(Number(purchase.quantity) > 0) || !(Number(purchase.price) > 0)) {
    throw unavailable("Select an active stock purchase.");
  }
  const purchaseDate = normalizeFarmDateKey(purchase.date, company.timeZone);
  if (!purchaseDate || date < purchaseDate) {
    throw invalid("The return date must be on or after the purchase date.");
  }

  const linkedReturns = history.filter(entry => entry.purchaseId === purchaseId);
  const returnedQuantity = linkedReturns.reduce((sum, entry) => sum + entry.quantity, 0);
  const returnedAmount = linkedReturns.reduce((sum, entry) => sum + entry.amount, 0);
  const stock = monetaryValue(item.totalStock);
  const cost = monetaryValue(item.totalCost);
  if (item.archived || stock === null || stock <= 0 || cost === null || cost < 0 || quantity > stock + epsilon) {
    throw unavailable("There is insufficient feed in stock for this return.");
  }
  if (quantity > Number(purchase.quantity) - returnedQuantity + epsilon) {
    throw unavailable("This quantity exceeds what can still be returned against this purchase.");
  }

  const itemName = item.feedName || "Feed";
  const expense = buildInventoryExpense({ ...purchase, itemId, itemName, type: "feed", sourceStockIndex });
  const expenseId = financeSyncDocumentId(expense.reference);
  const expenseRef = companyRef.collection("expenses").doc(expenseId);
  const ledger = (await transaction.get(expenseRef)).data();
  const source = item.financeEntries?.[expenseId];
  if (!ledger || ledger.voided || ledger.companyId !== companyId || ledger.sourceKind !== "inventory" ||
      ledger.sourceCollection !== "feeds" || ledger.sourceId !== itemId || ledger.sourceLineId !== purchaseId ||
      ledger.sourceStockIndex !== sourceStockIndex || ledger.reference !== expense.reference ||
      !source || source.voided || source.reference !== expense.reference ||
      !(Math.abs(Number(source.amount) - expense.amount) < 0.01) || !(Math.abs(Number(ledger.amount) - expense.amount) < 0.01)) {
    throw unavailable("Reconcile the linked purchase in Finance before recording this return.");
  }
  if (amount > roundMoney(expense.amount - returnedAmount) + epsilon) {
    throw unavailable("The return amount exceeds the remaining value of this purchase.");
  }

  const settlements = ledger.settlements || [];
  if (!Array.isArray(settlements)) throw unavailable("Reconcile the payments on this purchase before recording this return.");
  const paid = settlements.reduce((sum, entry) => sum + (monetaryValue(entry.amount) ?? NaN), 0);
  const netBill = amountAfterSupplierReturns(ledger);
  if (netBill === null || !Number.isFinite(paid) || paid < 0 || paid > netBill + epsilon) {
    throw unavailable("Reconcile the payments on this purchase before recording this return.");
  }
  const refunded = linkedReturns.reduce((sum, entry) => sum + entry.refundAmount, 0);
  if (refundReceived && amount > paid - refunded + epsilon) {
    throw unavailable("The refund exceeds the confirmed payments available on this purchase.");
  }

  const remainingStock = stock - quantity <= epsilon ? 0 : stock - quantity;
  const inventoryCost = remainingStock === 0 ? cost : cost * (quantity / stock);
  const appliedAmount = refundReceived ? 0 : Math.min(amount, Math.max(0, netBill - paid));
  const record = {
    id: operationId, purchaseId, date, quantity, amount, inventoryCost, appliedAmount,
    refundAmount: refundReceived ? amount : 0, notes: notes.trim(), createdBy: uid,
  };
  const adjustment = buildSupplierReturnExpense(itemId, itemName, item.unit || "kg", record);
  const returnRef = companyRef.collection("expenses").doc(financeSyncDocumentId(adjustment.reference));
  return {
    returnRef, adjustment, expenseRef, appliedAmount, alreadyApplied: ledger.supplierReturnApplied || 0,
    itemUpdate: { totalStock: remainingStock, totalCost: cost - inventoryCost, supplierReturnHistory: [...history, record] },
  };
}

function writeReturn(context, plan) {
  const { transaction, companyId, uid } = context;
  const timestamp = admin.firestore.FieldValue.serverTimestamp();
  transaction.create(plan.returnRef, {
    ...plan.adjustment, companyId, addedBy: uid, addedByName: "Inventory",
    paymentType: plan.adjustment.supplierRefundAmount > 0 ? "Cash" : "Supplier Credit",
    timestamp: Date.now(), createdAt: timestamp, updatedAt: timestamp,
  });
  if (plan.appliedAmount > 0) {
    transaction.update(plan.expenseRef, {
      supplierReturnApplied: plan.alreadyApplied + plan.appliedAmount, updatedAt: timestamp,
    });
  }
}

async function recordSupplierReturn(request, db) {
  const { companyId, itemId, purchaseId, operationId, quantity, amount, date, refundReceived, notes = "" } = request.data || {};
  validateLine({ itemId, purchaseId, quantity, amount });
  if (!documentId(operationId) || typeof refundReceived !== "boolean" || typeof notes !== "string" || notes.length > 500) {
    throw invalid("Choose a purchase and enter a valid return quantity and amount.");
  }
  return db.runTransaction(async transaction => {
    const context = await startReturn(transaction, db, request.auth?.uid, companyId, date, notes, "USD");
    const itemRef = context.companyRef.collection("feeds").doc(itemId);
    const item = (await transaction.get(itemRef)).data();
    const plan = await planReturn(context, item, { itemId, purchaseId, operationId, quantity, amount, refundReceived });
    if (plan) {
      writeReturn(context, plan);
      transaction.update(itemRef, { ...plan.itemUpdate, lastUpdated: admin.firestore.FieldValue.serverTimestamp() });
    }
    return { saved: true };
  });
}

async function recordSupplierReturnBatch(request, db) {
  const { companyId, operationId, date, notes = "", lines: requested } = request.data || {};
  // One line can write a credit, a purchase balance, and a feed update.
  if (typeof operationId !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(operationId) ||
      typeof notes !== "string" || notes.length > 500 ||
      !Array.isArray(requested) || !requested.length || requested.length > 150) {
    throw invalid("Select feed to return. A return can include up to 150 purchase lines.");
  }
  const byItem = new Map();
  const lines = requested.map((line, index) => {
    const { itemId, purchaseId, quantity, amount } = line || {};
    validateLine({ itemId, purchaseId, quantity, amount });
    const purchases = byItem.get(itemId) || new Map();
    if (purchases.has(purchaseId)) throw invalid("A purchase can appear only once in a bulk return.");
    const entry = { itemId, purchaseId, quantity, amount, refundReceived: false, operationId: `bulk:${operationId}:${index}` };
    purchases.set(purchaseId, entry);
    byItem.set(itemId, purchases);
    return entry;
  });

  return db.runTransaction(async transaction => {
    const context = await startReturn(transaction, db, request.auth?.uid, companyId, date, notes);
    const receiptRef = context.companyRef.collection("supplierReturnBatches").doc(operationId);
    const previous = (await transaction.get(receiptRef)).data();
    const receipt = { createdBy: context.uid, date, notes: context.notes, lines };
    if (previous) {
      if (isDeepStrictEqual(previous, receipt)) return { saved: true };
      throw unavailable("This bulk return has already been saved. Open a new return to record more feed.");
    }

    const updates = await Promise.all([...byItem].map(async ([itemId, purchases]) => {
      const itemRef = context.companyRef.collection("feeds").doc(itemId);
      let item = (await transaction.get(itemRef)).data();
      const plans = [];
      for (const line of purchases.values()) {
        try {
          const plan = await planReturn(context, item, line);
          if (!plan) throw unavailable("This return is already in the purchase history.");
          item = { ...item, ...plan.itemUpdate };
          plans.push(plan);
        } catch (error) {
          if (error instanceof HttpsError && item?.feedName) {
            throw new HttpsError(error.code, `${item.feedName}: ${error.message}`);
          }
          throw error;
        }
      }
      return { itemRef, plans };
    }));

    for (const { itemRef, plans } of updates) {
      for (const plan of plans) writeReturn(context, plan);
      transaction.update(itemRef, { ...plans.at(-1).itemUpdate, lastUpdated: admin.firestore.FieldValue.serverTimestamp() });
    }
    transaction.create(receiptRef, receipt);
    return { saved: true };
  });
}

exports.recordSupplierReturn = onCall({ region: "us-central1" }, request => recordSupplierReturn(request, admin.firestore()));
exports.recordSupplierReturnBatch = onCall({ region: "us-central1" }, request => recordSupplierReturnBatch(request, admin.firestore()));

async function recordCreditedPurchasePayment(request, db) {
  const { companyId, expenseId, payment } = request.data || {};
  if (!documentId(expenseId) || !documentId(payment?.id) || typeof payment.date !== "string" || !Number.isFinite(payment.amount)) {
    throw invalid("Enter a valid payment.");
  }
  await db.runTransaction(async transaction => {
    await assertCompanyMemberForCallable(db, request.auth?.uid, companyId, "manageFinance", { transaction });
    const ref = db.collection("companies").doc(companyId).collection("expenses").doc(expenseId);
    const expense = (await transaction.get(ref)).data();
    if (!expense || expense.companyId !== companyId || expense.sourceKind !== "inventory" || !(expense.supplierReturnApplied > 0)) {
      throw unavailable("The credited purchase could not be found.");
    }
    const entry = { id: payment.id, date: payment.date, amount: payment.amount };
    let settlements;
    try { settlements = appendSettlement(expense, entry); }
    catch (error) { throw invalid(error.message); }
    if (settlements !== expense.settlements) {
      transaction.update(ref, { settlements, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    }
  });
  return { saved: true };
}

exports.recordCreditedPurchasePayment = onCall({ region: "us-central1" }, request => recordCreditedPurchasePayment(request, admin.firestore()));
if (process.env.NODE_ENV === "test") exports.__test = { recordSupplierReturn, recordSupplierReturnBatch, recordCreditedPurchasePayment };
