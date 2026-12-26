const test = require('node:test');
const assert = require('node:assert/strict');
const { planCommands } = require('./orsonCommandPlan');

async function editTreatment(quantity, previousPrice, totalStock = 20) {
  const records = {
    ponds: { pondName: 'Pond A' },
    additives: {
      unit: 'kg', totalStock, totalCost: totalStock * 3,
      usageHistory: [{ id: 'usage', pondId: 'pond', quantity: 10, ...previousPrice }],
    },
  };
  const auth = {
    uid: 'owner', companyId: 'farm', company: { timeZone: 'UTC' },
    require() {}, checkPond() {},
    base: { collection: name => ({ doc: () => ({ get: async () => ({ exists: true, data: () => records[name] }) }) }) },
  };
  const plan = await planCommands({ auth, operationId: 'edit', commands: [{
    type: 'apply_pond_treatment', id: 'correction', recordId: 'usage', date: '2025-01-01',
    pondId: 'pond', itemType: 'additive', itemId: 'item', values: { quantity, unit: 'kg' },
  }] });
  return plan.writes.find(write => write.collection === 'additives').values;
}

test('a treatment edit preserves historical value when only unit price was recorded', async () => {
  for (const [quantity, expectedCost] of [[5, 10], [10, 20], [12, 26]]) {
    const saved = await editTreatment(quantity, { unitPrice: 2 });
    assert.equal(saved.usageHistory[0].totalCost, expectedCost);
    assert.equal(saved.usageHistory[0].unitPrice, expectedCost / quantity);
    assert.equal(saved.totalCost + expectedCost, 80);
    assert.equal(saved.totalStock + quantity, 30);
  }
});

test('treatment corrections use recorded total first and preserve value at zero remaining stock', async () => {
  const saved = await editTreatment(10, { totalCost: 24, unitPrice: 2 }, 0);
  assert.equal(saved.usageHistory[0].totalCost, 24);
  assert.equal(saved.totalCost, 0);
  await assert.rejects(editTreatment(12, {}), /historical.*cost/i);
});
