const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
require('../../../../../scripts/register-typescript.cjs');
const allocation = require('../../../../../shared/financeExpenseAllocation.ts');
const { allocateExpenseAcrossCyclePonds } = require('../../../../../shared/financeCycleAllocation.ts');
const { getFinanceAllocationCopy } = require('../../../../../shared/financeAllocationCopy.ts');
const source = ts.createSourceFile('page.tsx', fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8'), ts.ScriptTarget.Latest, true);
function evaluate(code, env) {
  const compiled = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(env), compiled)(...Object.values(env));
}
function initializer(name, env) {
  let found;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) found = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(found, name);
  return evaluate(`return (${found.getText(source)});`, env);
}
const cycles = [{ id: 'c1', cycleName: 'Cycle 1', status: 'active' }];
const ponds = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, pondName: `C${i + 1}`, cycleId: 'c1', pondArea: (i + 1) * 100, docStart: '2026-09-01', cycleStatus: 'active' }));
function preview(selectedAreaIds, options = {}) {
  const env = { ...allocation, useMemo: fn => fn(), isModalOpen: true, cycles, ponds, company: { id: 'farm', timeZone: 'Asia/Jakarta' }, formData: { date: '2026-09-10', category: 'Utilities', item: 'Preparation', amount: '1000000', paymentType: 'Cash' }, formType: 'expense', selectedAreaIds, fixedAllocationPonds: null, selectedPlIds: [], plQuantities: {}, editingTransaction: null, currencyConfig: { code: 'IDR', decimalPlaces: 0 }, ...options };
  const start = source.text.indexOf('  const allocationMethod =');
  const end = source.text.indexOf('  const editedCycle =', start);
  assert.ok(start >= 0 && end > start);
  Object.assign(env, evaluate(source.text.slice(start, end) + '\nreturn { allocationMethod, selectableAreaPonds, areaIds, areaTargets, allocationDecimals, allocationPreview };', env));
  return env;
}
async function saveExpense(env) {
  let saved;
  const alerts = [];
  Object.assign(env, { allocateExpenseAcrossCyclePonds, canManageFinance: true, user: { uid: 'owner', name: 'Owner' }, isCompanyWideExpense: false,
    save: { busy: false, acquire: () => true, id: () => 'operation', complete() {}, release() {} }, setIsSubmitting() {}, setIsModalOpen() {}, resetForm() {},
    cyclesLoading: false, pondsLoading: false, cyclesError: null, pondsError: null, formCycles: cycles,
    copy: value => value, allocationCopy: getFinanceAllocationCopy('id'), showAppAlert: value => alerts.push(value), t: { financeCycle: {} },
    db: {}, doc: (...args) => args, serverTimestamp: () => 0, removeUndefinedFields: value => value,
    createRecordOnce: async (db, ref, payload) => { saved = payload; }, financeView: { refresh: async () => {} },
  });
  await initializer('handlePost', env)({ preventDefault() {} });
  return { saved, alerts };
}
test('web defaults to active ponds and saves only the selected area shares', async () => {
  assert.equal(preview(null).allocationPreview.allocations.length, 10);
  const env = preview(['p0', 'p1', 'p2', 'p3']);
  const { saved, alerts } = await saveExpense(env);
  assert.deepEqual(alerts, []);
  assert.deepEqual(saved.pondAllocations.map(row => row.pondId), ['p0', 'p1', 'p2', 'p3']);
  assert.deepEqual(saved.pondAllocations.map(row => row.amount), [100000, 200000, 300000, 400000]);
  assert(allocation.hasValidExpenseAllocations(saved));
});
test('web blocks saving empty or unavailable pond selections', async () => {
  for (const ids of [[], ['missing']]) {
    const env = preview(ids);
    assert.equal(env.allocationPreview.error, 'noPonds');
    const { saved, alerts } = await saveExpense(env);
    assert.equal(saved, undefined);
    assert.equal(alerts.length, 1);
  }
});
test('web preserves saved historical area basis and allows explicit preparation targets', () => {
  const old = { ...ponds[0], id: 'old', pondArea: 250 };
  const saved = preview(null, { fixedAllocationPonds: [old], ponds: [] });
  assert.equal(saved.allocationPreview.allocations[0].pondId, 'old');
  assert.equal(saved.allocationPreview.totalBasis, 250);
  const future = { ...ponds[0], id: 'future', docStart: '2026-10-01' };
  assert(!preview(null, { ponds: [...ponds, future] }).areaIds.includes('future'));
  assert.equal(preview(['future'], { ponds: [...ponds, future] }).allocationPreview.allocations[0].amount, 1000000);
});
test('web PL quantities still determine their invoice shares', async () => {
  const env = preview(null, { formData: { date: '2026-09-10', category: 'Seed / PL', amount: '1000000' }, selectedPlIds: ['p0', 'p1'], plQuantities: { p0: 100, p1: 300 } });
  const { saved } = await saveExpense(env);
  assert.deepEqual(saved.pondAllocations.map(row => row.amount), [250000, 750000]);
});
test('web reopening and resetting the form clears an earlier area selection', () => {
  for (const name of ['openTransactionForm', 'resetForm']) {
    let selected = ['p0'];
    const noop = () => {};
    const env = { save: { reset: () => true }, setInputMenuOpen: noop, setEditingTransaction: noop, setSelectedPlIds: noop, setSelectedAreaIds: value => { selected = value; }, setPlQuantities: noop, setFixedAllocationPonds: noop, setFormType: noop, setFormData: noop, setIsModalOpen: noop, today: '2026-09-10', formType: 'expense', EXPENSE_CATEGORIES: ['Utilities'], INCOME_CATEGORIES: ['Sales'], PAYMENT_TYPES: ['Cash'], cycleScope: 'all', activeCycles: cycles };
    initializer(name, env)('expense');
    assert.equal(selected, null, name);
  }
});
test('area selector opens before an amount is entered and only PL shows quantity inputs', () => {
  const panelFile = path.resolve(__dirname, '../../../components/FinanceAllocationPanel.tsx');
  const compiled = ts.transpileModule(fs.readFileSync(panelFile, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const updates = [];
  const panelModule = { exports: {} };
  const imports = name => name === 'react' ? { useState: value => [value, next => updates.push(next)], useRef: () => ({ current: null }), useEffect() {} }
    : name.endsWith('.css') ? { default: { selector: 'selector', quantity: 'quantity' } }
      : name.includes('financeExpenseAllocation') ? allocation : require(name);
  new Function('require', 'module', 'exports', compiled)(imports, panelModule, panelModule.exports);
  const nodes = element => !element ? [] : Array.isArray(element) ? element.flatMap(nodes) : typeof element === 'object' ? [element, ...nodes(element.props?.children)] : [];
  const props = { ponds, preview: allocation.buildProductionAllocation(0, 'active_pond_area', ponds), selectedIds: ['p0'], quantities: {}, onSelection() {}, onQuantity() {}, copy: getFinanceAllocationCopy('id'), formatCurrency: String, currencySymbol: 'Rp' };
  const area = nodes(panelModule.exports.default({ ...props, method: 'active_pond_area' }));
  const selector = area.find(node => node.type === 'button' && node.props.className === 'selector');
  assert.ok(selector);
  selector.props.onClick();
  assert.deepEqual(updates, ['', true]);
  assert.equal(area.filter(node => node.type === 'input' && node.props.type === 'number').length, 0);
  const pl = nodes(panelModule.exports.default({ ...props, method: 'pl_quantity' }));
  assert.equal(pl.filter(node => node.type === 'input' && node.props.type === 'number').length, 1);
});
