const assert = require('node:assert/strict');
const { test } = require('node:test');
process.env.NODE_ENV = 'test';
const { recordSupplierReturn, recordSupplierReturnBatch, recordCreditedPurchasePayment } = require('./supplierReturns').__test;
const { buildInventoryExpense, financeSourceEntry, financeSyncDocumentId } = require('./shared/orsonDomain/financeSync');

const purchase = { id: 'stock-1', date: '2026-09-05', quantity: 100, price: 2 };
const usage = { id: 'usage-1', date: '2026-09-06', quantity: 70, pondId: 'pond-1', totalCost: 140 };
const itemPath = 'companies/farm/feeds/finisher';
const expense = buildInventoryExpense({ ...purchase, type: 'feed', itemId: 'finisher', itemName: 'Finisher' });
const expenseId = financeSyncDocumentId(expense.reference);
const expensePath = `companies/farm/expenses/${expenseId}`;
const returnPath = id => `companies/farm/expenses/sync_INVENTORY-RETURN-finisher-${id}`;

function fixture({ settlements = [], stock = 30, cost = 75 } = {}) {
  const records = new Map([
    ['companies/farm', { ownerId: 'owner', teamMembers: ['staff', 'viewer'], currency: 'AUD', timeZone: 'Asia/Jakarta' }],
    ['users/owner', { companyId: 'farm', role: 'owner' }],
    ['users/staff', { companyId: 'farm', role: 'technician' }],
    ['users/viewer', { companyId: 'farm', role: 'mechanic' }],
    [itemPath, {
      companyId: 'farm', feedName: 'Finisher', unit: 'kg', totalStock: stock, totalCost: cost,
      stockInHistory: [purchase], usageHistory: [usage], financeEntries: { [expenseId]: financeSourceEntry(expense) },
    }],
    [expensePath, { ...expense, companyId: 'farm', settlements }],
  ]);
  const ref = path => ({ path, collection: name => ref(`${path}/${name}`), doc: name => ref(`${path}/${name}`) });
  const db = {
    collection: ref,
    runTransaction: async callback => {
      const writes = new Map();
      const result = await callback({
        get: async ({ path }) => {
          assert.equal(writes.size, 0, 'Read before staging writes');
          return { exists: records.has(path), data: () => records.get(path) };
        },
        create: ({ path }, row) => {
          assert(!records.has(path));
          writes.set(path, row);
        },
        update: ({ path }, patch) => {
          assert(records.has(path));
          writes.set(path, { ...records.get(path), ...patch });
        },
      });
      for (const [path, row] of writes) records.set(path, row);
      return result;
    },
  };
  const data = {
    companyId: 'farm', itemId: 'finisher', purchaseId: purchase.id,
    operationId: 'return-1', date: '2026-09-12', quantity: 10, amount: 20, refundReceived: false,
  };
  return {
    records,
    submit: (override = {}, uid = 'staff') => recordSupplierReturn({ auth: { uid }, data: { ...data, ...override } }, db),
    submitBatch: (lines, operationId = 'batch-1') => recordSupplierReturnBatch({ auth: { uid: 'staff' }, data: { companyId: 'farm', date: data.date, operationId, lines } }, db),
    pay: (amount, uid = 'owner') => recordCreditedPurchasePayment({
      auth: { uid }, data: { companyId: 'farm', expenseId, payment: { id: 'payment-1', date: '2026-09-13', amount } },
    }, db),
  };
}

test('partial supplier return deducts average-cost stock and posts one linked credit on retry', async () => {
  const farm = fixture();
  await farm.submit({ amount: 18 });
  const item = farm.records.get(itemPath);
  const bill = farm.records.get(expensePath);
  const credit = farm.records.get(returnPath('return-1'));
  assert.equal(item.totalStock, 20);
  assert.equal(item.totalCost, 50);
  assert.deepEqual(item.stockInHistory, [purchase]);
  assert.deepEqual(item.usageHistory, [usage]);
  assert.equal(bill.amount, 200);
  assert.equal(bill.supplierReturnApplied, 18);
  assert.equal(credit.amount, -18);
  assert.equal(credit.purchaseId, purchase.id);
  await farm.submit({ amount: 18 });
  await assert.rejects(farm.submit({ amount: 19 }), { code: 'failed-precondition' });
  assert.equal(farm.records.get(itemPath), item);
  assert.equal(farm.records.get(expensePath), bill);
});

test('bulk return atomically applies all selected lines, including two purchases of one feed', async () => {
  const farm = fixture();
  const addPurchase = (itemId, stock) => {
    const details = buildInventoryExpense({ ...stock, type: 'feed', itemId, itemName: itemId,
      sourceStockIndex: farm.records.get(`companies/farm/feeds/${itemId}`).stockInHistory.length });
    const id = financeSyncDocumentId(details.reference);
    const path = `companies/farm/feeds/${itemId}`;
    const item = farm.records.get(path);
    item.stockInHistory = [...item.stockInHistory, stock];
    item.financeEntries = { ...item.financeEntries, [id]: financeSourceEntry(details) };
    farm.records.set(`companies/farm/expenses/${id}`, { ...details, companyId: 'farm' });
  };
  addPurchase('finisher', { ...purchase, id: 'newer', quantity: 10, price: 3 });
  const growerPath = 'companies/farm/feeds/grower';
  farm.records.set(growerPath, { companyId: 'farm', totalStock: 20, totalCost: 40, stockInHistory: [], usageHistory: [] });
  addPurchase('grower', { ...purchase, id: 'grower-purchase' });
  const lines = [
    { itemId: 'finisher', purchaseId: 'newer', quantity: 10, amount: 30 },
    { itemId: 'finisher', purchaseId: purchase.id, quantity: 20, amount: 40 },
    { itemId: 'grower', purchaseId: 'grower-purchase', quantity: 20, amount: 40 },
  ];
  const before = new Map(farm.records);
  await assert.rejects(farm.submitBatch([...lines.slice(0, 2), { ...lines[2], quantity: 21 }]), { code: 'failed-precondition' });
  assert.deepEqual(farm.records, before);
  await assert.rejects(farm.submitBatch([lines[0], lines[0]]), { code: 'invalid-argument' });

  await farm.submitBatch(lines);
  const after = new Map(farm.records);
  await farm.submitBatch(lines);
  assert.deepEqual(farm.records, after);
  await assert.rejects(farm.submitBatch(lines.slice(1)), { code: 'failed-precondition' });
  assert.equal(farm.records.get(itemPath).totalStock, 0);
  assert.equal(farm.records.get(itemPath).totalCost, 0);
  assert.equal(farm.records.get(itemPath).supplierReturnHistory.length, 2);
  assert.deepEqual(farm.records.get(itemPath).usageHistory, [usage]);
  assert.equal(farm.records.get(growerPath).totalStock, 0);
  const credits = [...farm.records.values()].filter(row => row.sourceKind === 'inventoryReturn');
  assert.equal(credits.length, 3);
  assert.equal(credits.reduce((sum, row) => sum + row.amount, 0), -110);
});

test('paid purchases record credits without cash, or a confirmed refund when selected', async () => {
  const settlements = [{ id: 'paid', amount: 200, date: '2026-09-07' }];
  const farm = fixture({ settlements });
  await farm.submit({ refundReceived: true, quantity: 20, amount: 40 });
  await farm.submit({ operationId: 'return-2' });
  assert.deepEqual(farm.records.get(expensePath).settlements, settlements);
  assert.equal(farm.records.get(expensePath).supplierReturnApplied, undefined);
  assert.equal(farm.records.get(returnPath('return-1')).supplierRefundAmount, 40);
  assert.equal(farm.records.get(returnPath('return-2')).supplierRefundAmount, 0);
  assert.equal(farm.records.get(itemPath).totalStock, 0);
  assert.equal(farm.records.get(itemPath).totalCost, 0);
});

test('the return applies only to the unpaid balance and caps subsequent payments', async () => {
  const farm = fixture({ settlements: [{ id: 'paid', amount: 170, date: '2026-09-07' }] });
  await farm.submit({ quantity: 20, amount: 40 });
  assert.equal(farm.records.get(expensePath).supplierReturnApplied, 30);
  await assert.rejects(farm.pay(1), { code: 'invalid-argument' });
  const farmWithBalance = fixture();
  await farmWithBalance.submit();
  await assert.rejects(farmWithBalance.pay(181), { code: 'invalid-argument' });
  await assert.rejects(farmWithBalance.pay(180, 'viewer'), { code: 'permission-denied' });
  await farmWithBalance.pay(180);
  await farmWithBalance.pay(180);
  assert.equal(farmWithBalance.records.get(expensePath).settlements.length, 1);
});

test('invalid stock, purchase, or permissions leave both records untouched', async () => {
  const farm = fixture();
  const original = farm.records.get(itemPath);
  await assert.rejects(farm.submit({ quantity: 31 }), { code: 'failed-precondition' });
  await assert.rejects(farm.submit({ refundReceived: true }), { code: 'failed-precondition' });
  await assert.rejects(farm.submit({ purchaseId: 'missing' }), { code: 'failed-precondition' });
  await assert.rejects(farm.submit({ date: '2026-09-04' }), { code: 'invalid-argument' });
  await assert.rejects(farm.submit({}, 'viewer'), { code: 'permission-denied' });
  assert.equal(farm.records.get(itemPath), original);
  assert.equal(farm.records.has(returnPath('return-1')), false);
});
