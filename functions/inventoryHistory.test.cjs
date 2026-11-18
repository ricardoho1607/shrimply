const assert = require("node:assert/strict");
const { test } = require("node:test");
process.env.NODE_ENV = "test";
const { inventoryHistoryFields } = require("./shared/orsonDomain/inventoryHistoryEdit");
const { buildInventoryExpense, financeSourceEntry, financeSyncDocumentId } = require("./shared/orsonDomain/financeSync");
const { editInventoryHistory } = require("./inventoryHistory").__test;

const date = "2026-09-09";
const purchase = { id: "purchase-1", date, quantity: 10, price: 5, notes: "Delivery" };
const usage = { id: "usage-1", date, quantity: 2, unitPrice: 5, pondId: "p1", pondCycleId: "cycle-1" };

function fixture(itemType = "feed", itemOverrides = {}, ledgerOverrides = {}) {
  const collection = itemType === "feed" ? "feeds" : "additives";
  const itemPath = `companies/farm/${collection}/item-1`;
  const expense = buildInventoryExpense({ ...purchase, type: itemType, itemId: "item-1", itemName: "Product" });
  const expenseId = financeSyncDocumentId(expense.reference);
  const expensePath = `companies/farm/expenses/${expenseId}`;
  const records = new Map([
    ["companies/farm", { ownerId: "owner", teamMembers: ["staff", "viewer"], timeZone: "Australia/Melbourne" }],
    ["users/staff", { companyId: "farm", role: "technician" }],
    ["users/viewer", { companyId: "farm", role: "mechanic" }],
    [itemPath, {
      companyId: "farm", unit: "kg", [itemType === "feed" ? "feedName" : "additiveName"]: "Product",
      totalStock: 8, totalCost: 40, stockInHistory: [purchase], usageHistory: [usage],
      financeEntries: { [expenseId]: financeSourceEntry(expense) },
      ...itemOverrides,
    }],
    [expensePath, { ...expense, companyId: "farm", ...ledgerOverrides }],
  ]);
  const ref = path => ({
    path,
    collection: name => ref(`${path}/${name}`),
    doc: name => ref(`${path}/${name}`),
  });
  const db = {
    collection: ref,
    runTransaction: async callback => {
      const writes = [];
      await callback({
        get: async ({ path }) => {
          assert.equal(writes.length, 0, "Firestore needs all reads before the first write");
          return { exists: records.has(path), data: () => records.get(path) };
        },
        update: ({ path }, patch) => {
          assert(records.has(path));
          writes.push([path, patch]);
        },
      });
      for (const [path, patch] of writes) records.set(path, { ...records.get(path), ...patch });
    },
  };
  return {
    item: () => records.get(itemPath),
    expense: () => records.get(expensePath),
    expenseId,
    submit(kind, record, changes, uid = "staff") {
      const before = inventoryHistoryFields(kind, record, "Australia/Melbourne");
      return editInventoryHistory({
        auth: { uid },
        data: { companyId: "farm", itemId: "item-1", itemType, kind, recordId: record.id, before, fields: { ...before, ...changes } },
      }, db);
    },
  };
}

for (const type of ["feed", "additive"]) {
  test(`editing a ${type === "feed" ? "feed" : "pond additive"} purchase updates stock, history, and the same expense`, async () => {
    const farm = fixture(type);
    const changes = { quantity: "11.5", price: "6", date: "2026-09-10", expiry: "2027-09-10", notes: "Corrected delivery" };
    await farm.submit("purchase", purchase, changes);
    const updated = farm.item();
    assert.equal(updated.totalStock, 9.5);
    assert.equal(updated.totalCost, 59);
    assert.equal(updated.stockInHistory[0].quantity, 11.5);
    assert.equal(updated.stockInHistory[0].expiry, changes.expiry);
    assert.equal(updated.stockInHistory[0].id, purchase.id);
    assert.equal(updated.stockInHistory[0].editedBy, "staff");
    assert.deepEqual(updated.usageHistory, [usage]);
    const expense = farm.expense();
    assert.equal(expense.amount, 69);
    assert.equal(expense.date, changes.date);
    assert.equal(expense.item, "Product - 11.5 kg");
    assert.equal(expense.notes, "Auto-synced from inventory: Corrected delivery");
    assert.deepEqual(updated.financeEntries[farm.expenseId], financeSourceEntry(expense));

    await farm.submit("purchase", purchase, changes);
    assert.equal(farm.item(), updated, "Retrying an acknowledged purchase edit applies the delta once");
    await assert.rejects(farm.submit("purchase", purchase, { notes: "Stale draft" }), { code: "aborted" });
  });
}

test("usage changes use the historical cost for returns and today's average cost for added usage", async () => {
  const farm = fixture("additive", { totalCost: 80 });
  await farm.submit("usage", usage, { quantity: "3", notes: "Correction" });
  assert.equal(farm.item().totalStock, 7);
  assert.equal(farm.item().totalCost, 70);
  const updatedUsage = farm.item().usageHistory[0];
  assert.equal(updatedUsage.totalCost, 20);
  assert.equal(updatedUsage.pondCycleId, usage.pondCycleId);
  assert.equal(farm.expense().amount, 50);

  await farm.submit("usage", updatedUsage, { quantity: "1.5", date: "2026-09-12" });
  assert.equal(farm.item().totalStock, 8.5);
  assert.equal(farm.item().totalCost, 80);
  assert.equal(farm.item().usageHistory[0].totalCost, 10);
  assert.equal(farm.item().usageHistory[0].date, "2026-09-12");
});

test("invalid stock or payment changes leave both documents intact, while payment notes can be corrected", async () => {
  const farm = fixture("feed");
  await assert.rejects(farm.submit("usage", usage, { quantity: "20" }), { code: "failed-precondition" });
  await assert.rejects(farm.submit("purchase", purchase, { quantity: "1" }), { code: "failed-precondition" });
  assert.equal(farm.item().totalStock, 8);
  assert.equal(farm.expense().amount, 50);

  const paid = fixture("feed", {}, { settlements: [{ amount: 20 }] });
  await assert.rejects(paid.submit("purchase", purchase, { price: "6" }), { code: "failed-precondition" });
  await paid.submit("purchase", purchase, { notes: "Updated delivery note" });
  assert.equal(paid.expense().amount, 50);
  assert.deepEqual(paid.expense().settlements, [{ amount: 20 }]);
  assert.equal(paid.item().totalCost, 40);
});

test("history edits enforce inventory access and protect linked usage, voids, and mismatched expenses", async () => {
  for (const linked of [
    { ...usage, source: "daily_feed_record" },
    { ...usage, notes: "Feed screen record" },
    { ...usage, source: "treatmentMixProduction" },
  ]) {
    const farm = fixture("feed", { usageHistory: [linked] });
    await assert.rejects(farm.submit("usage", linked, { quantity: "3" }), { code: "failed-precondition" });
  }
  const farm = fixture("additive", {}, { sourceId: "another-item" });
  await assert.rejects(farm.submit("usage", usage, { quantity: "3" }, "viewer"), { code: "permission-denied" });
  await assert.rejects(farm.submit("purchase", purchase, { quantity: "11" }), { code: "failed-precondition" });
  const voided = { ...purchase, voided: true };
  const voidedFarm = fixture("feed", { stockInHistory: [voided] });
  await assert.rejects(voidedFarm.submit("purchase", voided, { quantity: "11" }), { code: "failed-precondition" });
});
