const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
require('../scripts/register-typescript.cjs');
const allocation = require('../shared/financeExpenseAllocation.ts');
const { allocateExpenseAcrossCyclePonds } = require('../shared/financeCycleAllocation.ts');
const source = ts.createSourceFile('finance.tsx', fs.readFileSync(__dirname + '/finance.tsx', 'utf8'), ts.ScriptTarget.Latest, true);
function initializer(name, env) {
  let found;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) found = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(found, name);
  const code = ts.transpileModule(`return (${found.getText(source)});`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(env), code)(...Object.values(env));
}
const cycles = [{ id: 'c1', cycleName: 'Cycle 1', status: 'active' }];
const ponds = Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, pondName: `C${index + 1}`, cycleId: 'c1', pondArea: (index + 1) * 100, docStart: '2026-09-01', cycleStatus: 'active' }));
function preview(selectedAreaIds, options = {}) {
  const env = { ...allocation, cycles, ponds, company: { timeZone: 'Asia/Jakarta' }, formData: { date: '2026-09-10', category: 'Utilities', item: 'Preparation', amount: '1000000', paymentType: 'Cash' }, formType: 'expense', selectedAreaIds, fixedAllocationPonds: null, selectedPlIds: [], plQuantities: {}, editingExpense: null, currencyConfig: { code: 'IDR', decimalPlaces: 0 }, ...options };
  const start = source.text.indexOf('  const allocationMethod =');
  const end = source.text.indexOf('  const hasFinanceAccess =', start);
  const code = ts.transpileModule(source.text.slice(start, end) + '\nreturn { allocationMethod, selectableAreaPonds, areaIds, areaTargets, allocationDecimals, allocationPreview };', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  Object.assign(env, new Function(...Object.keys(env), code)(...Object.values(env)));
  return env;
}
test('mobile defaults to eligible ponds and saves only the chosen four shares', async () => {
  assert.equal(preview(null).allocationPreview.allocations.length, 10);
  const env = preview(['p0', 'p1', 'p2', 'p3']);
  assert.deepEqual(env.allocationPreview.allocations.map(row => row.pondId), ['p0', 'p1', 'p2', 'p3']);
  let saved;
  Object.assign(env, { allocateExpenseAcrossCyclePonds, canManageFinance: true, user: { uid: 'owner', name: 'Owner' }, company: { ...env.company, id: 'farm' }, isCompanyWideExpense: false,
    save: { acquire: () => true, id: () => 'operation', complete() {}, release() {} }, setSubmitting() {}, setShowForm() {}, resetForm() {}, loadData: async () => {},
    financeService: { addExpense: async (companyId, data) => { saved = data; } }, Alert: { alert() {} }, t: {}, });
  await initializer('handleSubmit', env)();
  assert.ok(saved);
  assert.deepEqual(saved.pondAllocations.map(row => row.pondId), ['p0', 'p1', 'p2', 'p3']);
  assert.equal(saved.pondAllocations.reduce((sum, row) => sum + row.amount, 0), 1000000);
  assert(allocation.hasValidExpenseAllocations(saved));
});
test('mobile lets the user explicitly choose a future stocking for preparation costs', () => {
  const future = { ...ponds[0], id: 'future', docStart: '2026-10-01' };
  const defaults = preview(null, { ponds: [...ponds, future] });
  assert(!defaults.areaIds.includes('future'));
  assert(defaults.selectableAreaPonds.some(pond => pond.id === 'future'));
  const selected = preview(['future'], { ponds: [...ponds, future] });
  assert.equal(selected.allocationPreview.allocations[0].amount, 1000000);
});
test('mobile preserves saved historical shares while editing and blocks empty selections', () => {
  const saved = { ...ponds[0], id: 'old', pondArea: 250 };
  const env = preview(null, { fixedAllocationPonds: [saved], ponds: [] });
  assert.equal(env.allocationPreview.allocations[0].pondId, 'old');
  assert.equal(env.allocationPreview.totalBasis, 250);
  assert.equal(preview([]).allocationPreview.error, 'noPonds');
  assert.equal(preview(['missing']).allocationPreview.error, 'noPonds');
});
test('mobile PL invoice quantities still determine their shares', () => {
  const env = preview(null, { formData: { date: '2026-09-10', category: 'Seed / PL', amount: '1000000' }, selectedPlIds: ['p0', 'p1'], plQuantities: { p0: 100, p1: 300 } });
  assert.deepEqual(env.allocationPreview.allocations.map(row => row.amount), [250000, 750000]);
});
