const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
require('../../../../../scripts/register-typescript.cjs');
const allocation = require('../../../../../shared/financeExpenseAllocation.ts');
const { hasFarmPermission } = require('../../../../../shared/permissions.ts');
const farmDate = require('../../../../../shared/farmDate.ts');

function createStatefulMemoRuntime() {
  const cells = [];
  let cursor = 0;
  const sameDeps = (a, b) => Boolean(a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i])));
  const useMemo = (fn, deps) => {
    const idx = cursor++;
    if (!sameDeps(cells[idx]?.deps, deps)) cells[idx] = { value: fn(), deps };
    return cells[idx].value;
  };
  const useCallback = (fn, deps) => useMemo(() => fn, deps);
  const beginRender = () => { cursor = 0; };
  return { useMemo, useCallback, beginRender };
}

function createFinanceHookHarness(mockView) {
  const cells = [];
  const effects = [];
  const timers = [];
  let cursor = 0;
  let client;
  const auth = { currentUser: { uid: 'owner', metadata: { lastSignInTime: 's1' } } };
  const context = {
    user: { uid: 'owner', role: 'owner', companyId: 'farm1' },
    company: { id: 'farm1', ownerId: 'owner', timeZone: 'Asia/Jakarta' },
  };
  const same = (a, b) => Boolean(a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i])));
  const memo = (fn, deps) => {
    const idx = cursor++;
    if (!same(cells[idx]?.deps, deps)) cells[idx] = { value: fn(), deps };
    return cells[idx].value;
  };
  const react = {
    useState(init) {
      const idx = cursor++;
      cells[idx] ||= { value: typeof init === 'function' ? init() : init };
      return [
        cells[idx].value,
        (v) => { cells[idx].value = typeof v === 'function' ? v(cells[idx].value) : v; },
      ];
    },
    useRef(init) {
      const idx = cursor++;
      cells[idx] ||= { current: init };
      return cells[idx];
    },
    useMemo: memo,
    useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect(fn, deps) {
      const idx = cursor++;
      if (!same(cells[idx]?.deps, deps)) {
        const old = cells[idx];
        cells[idx] = { deps };
        effects.push(() => {
          old?.cleanup?.();
          cells[idx].cleanup = fn();
        });
      }
    },
  };
  react.useLayoutEffect = react.useEffect;

  const sessionMod = { exports: {} };
  const sessionCode = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, '../../../lib/webSessionCache.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  new Function('exports', 'module', 'window', sessionCode)(sessionMod.exports, sessionMod, {});

  const revisions = { webFinanceRevision: 1, webPondChoicesRevision: 1 };
  const modules = {
    react,
    '@/lib/firebase': { app: {}, auth },
    '@/contexts/AuthContext': { useAuth: () => context },
    './useWebRevisions': { useWebRevisions: () => revisions },
    '@/lib/webSessionCache': sessionMod.exports,
    '@/lib/webViewCache': {
      readWebView: async () => null,
      saveWebView: async () => {},
      removeWebView: async () => {},
      isWebViewConnectionError: () => false,
    },
    '@/lib/regionalCallable': {
      callRegionalCallable: async (_, name, query) => ({ data: typeof mockView === 'function' ? mockView(query) : mockView }),
    },
  };

  const hookMod = { exports: {} };
  const hookCode = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, '../../../hooks/useWebFinanceView.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  new Function('require', 'exports', 'module', 'setTimeout', 'clearTimeout', hookCode)(
    (name) => modules[name],
    hookMod.exports,
    hookMod,
    (fn) => { timers.push(fn); return timers.length; },
    () => {},
  );

  const renderWithHooks = (component) => {
    cursor = 0;
    client = component();
    while (effects.length) effects.shift()();
    return client;
  };
  const render = (...args) => renderWithHooks(() => hookMod.exports.useWebFinanceView(...args));
  const settle = async (cycle, tab, search, enabled) => {
    for (let i = 0; i < 15; i++) {
      render(cycle, tab, search, enabled);
      while (timers.length) timers.shift()();
      await Promise.resolve();
      await Promise.resolve();
    }
    return render(cycle, tab, search, enabled);
  };
  return { render, settle, context, revisions, react, renderWithHooks, useWebFinanceView: hookMod.exports.useWebFinanceView,
    flush: async () => { while (timers.length) timers.shift()(); await new Promise(resolve => setImmediate(resolve)); },
    cleanup: () => cells.forEach(c => c?.cleanup?.()) };
}

test('useWebFinanceView preserves duplicate-record order parity, memoizes page/recent, and indexes in O(N)', async (t) => {
  const r1 = { id: 'dup', type: 'expense', amount: 100, tag: 'first' };
  const r2 = { id: 'dup', type: 'expense', amount: 200, tag: 'second' };
  const r3 = { id: 'dup', type: 'income', amount: 300, tag: 'income-same-id' };
  const r4 = { id: 'solo', type: 'expense', amount: 400, tag: 'solo' };
  const duplicateView = {
    summary: { totalExpense: 700, totalIncome: 300, profit: -400, count: 4, expenseCount: 3, incomeCount: 1, months: [] },
    records: [r1, r2, r3, r4],
    pageIds: ['expense:solo', 'expense:missing', 'expense:dup', 'income:dup', 'expense:dup'],
    recentIds: ['income:dup', 'expense:dup'],
    nextCursor: null,
    resetRequired: false,
    ponds: [{ id: 'p1', pondName: 'A1' }],
  };

  const hDup = createFinanceHookHarness(duplicateView);
  t.after(hDup.cleanup);
  const first = await hDup.settle('all', 'overview', '', true);
  assert.deepEqual(first.page, [r4, r1, r2, r3, r1, r2]);
  assert.deepEqual(first.recent, [r3, r1, r2]);

  // Re-rendering with unchanged view returns identical memoized references
  const second = hDup.render('all', 'overview', '', true);
  assert.equal(second.page, first.page, 'page array reference should stay memoized across renders');
  assert.equal(second.recent, first.recent, 'recent array reference should stay memoized across renders');
  assert.equal(second.records, first.records);
  assert.equal(second.ponds, first.ponds);

  // O(N) lookup bound on 300 records and 300 pageIds
  let recordReads = 0;
  const rawRecords = Array.from({ length: 300 }, (_, i) => ({ id: `exp-${i}`, type: 'expense', amount: 100 + i }));
  const proxiedRecords = new Proxy(rawRecords, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) recordReads++;
      return Reflect.get(target, prop, receiver);
    },
  });
  const largeView = {
    summary: { totalExpense: 30000, totalIncome: 0, profit: -30000, count: 300, expenseCount: 300, incomeCount: 0, months: [] },
    records: proxiedRecords,
    pageIds: rawRecords.map(r => `expense:${r.id}`).reverse(),
    recentIds: rawRecords.slice(0, 5).map(r => `expense:${r.id}`),
    nextCursor: null,
    resetRequired: false,
    ponds: [],
  };

  const hLarge = createFinanceHookHarness(largeView);
  t.after(hLarge.cleanup);
  const settled = await hLarge.settle('all', 'expenses', '', true);
  assert.equal(settled.page.length, 300);
  assert.equal(settled.page[0].id, 'exp-299');
  assert.equal(settled.page[299].id, 'exp-0');
  assert.ok(
    recordReads <= rawRecords.length * 3,
    `Expected O(N) initial index build (<= ${rawRecords.length * 3} reads), got ${recordReads}`,
  );

  const readsBeforeRerenders = recordReads;
  for (let i = 0; i < 20; i++) {
    const next = hLarge.render('all', 'expenses', '', true);
    assert.equal(next.page, settled.page);
    assert.equal(next.recent, settled.recent);
  }
  assert.equal(
    recordReads - readsBeforeRerenders,
    0,
    `Expected 0 record scans across 20 unchanged re-renders, got ${recordReads - readsBeforeRerenders}`,
  );
});

test('FinancePage gates allocation derivations on isModalOpen, memoizes steady renders, and preserves edit/fixedAllocationPonds parity', () => {
  const pageSource = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
  const start = pageSource.indexOf('  const allocationMethod =');
  const end = pageSource.indexOf('  const editedCycle =', start);
  assert.ok(start >= 0 && end > start, 'allocation block boundaries');
  const blockCode = ts.transpileModule(
    pageSource.slice(start, end) + '\nreturn { allocationMethod, financePonds, activeAreaPonds, selectableAreaPonds, areaIds, areaTargets, selectablePlPonds, plTargets, allocationDecimals, allocationPreview };',
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;

  const runtime = createStatefulMemoRuntime();
  const counts = { active: 0, pl: 0, build: 0 };
  const trackedAllocation = {
    ...allocation,
    getActiveExpensePonds: (...args) => { counts.active++; return allocation.getActiveExpensePonds(...args); },
    getPlExpensePonds: (...args) => { counts.pl++; return allocation.getPlExpensePonds(...args); },
    buildProductionAllocation: (...args) => { counts.build++; return allocation.buildProductionAllocation(...args); },
  };

  const cycles = [
    { id: 'c1', cycleName: 'Cycle 1', status: 'active' },
    { id: 'c2', cycleName: 'Cycle 2', status: 'active' },
  ];
  const ponds = Array.from({ length: 20 }, (_, i) => ({
    id: `p${i}`,
    pondName: `B${Math.floor(i / 10) + 1}-P${(i % 10) + 1}`,
    blockName: `Block ${Math.floor(i / 10) + 1}`,
    cycleId: i < 10 ? 'c1' : 'c2',
    pondArea: 1000 + i * 100,
    initialPopulation: 100000 + i * 10000,
    cycleStatus: 'active',
    docStart: '2026-08-01',
  }));
  const company = { id: 'farm', timeZone: 'Asia/Jakarta' };
  const currencyConfig = { code: 'IDR', decimalPlaces: 0 };
  const emptyPlQuantities = {};
  const emptySelectedPlIds = [];

  const runRender = (overrides = {}) => {
    runtime.beginRender();
    const env = {
      ...trackedAllocation,
      useMemo: runtime.useMemo,
      useCallback: runtime.useCallback,
      cycles,
      ponds,
      company,
      currencyConfig,
      isModalOpen: false,
      formType: 'expense',
      formData: { date: '2026-08-15', category: 'Utilities', item: '', amount: '1000000', paymentType: 'Cash' },
      selectedAreaIds: null,
      fixedAllocationPonds: null,
      selectedPlIds: emptySelectedPlIds,
      plQuantities: emptyPlQuantities,
      editingTransaction: null,
      ...overrides,
    };
    return new Function(...Object.keys(env), blockCode)(...Object.values(env));
  };

  // 1. Modal closed: 20 re-renders (e.g. typing in search bar) should do ZERO allocation/pond-sort work
  for (let i = 0; i < 20; i++) {
    const res = runRender({ isModalOpen: false });
    assert.equal(res.allocationPreview.allocations.length, 0);
  }
  assert.deepEqual(counts, { active: 0, pl: 0, build: 0 }, 'modal closed must skip all allocation derivations');

  // 2. Open modal for Utilities (active_pond_area)
  const openFirst = runRender({ isModalOpen: true });
  assert.equal(openFirst.allocationPreview.allocations.length, 20);
  assert.equal(openFirst.allocationPreview.error, null);
  assert.equal(counts.active, 2, 'activeAreaPonds + selectableAreaPonds computed once on modal open');
  assert.equal(counts.pl, 0, 'PL ponds skipped when allocationMethod is active_pond_area');
  assert.equal(counts.build, 1);

  // 3. Typing into item description while modal open: zero recomputations
  const afterItem = runRender({
    isModalOpen: true,
    formData: { date: '2026-08-15', category: 'Utilities', item: 'Electricity Aug', amount: '1000000', paymentType: 'Cash' },
  });
  assert.equal(afterItem.allocationPreview, openFirst.allocationPreview);
  assert.deepEqual(counts, { active: 2, pl: 0, build: 1 });

  // 4. Typing into amount while modal open: only buildProductionAllocation runs, NOT getActiveExpensePonds
  const afterAmount = runRender({
    isModalOpen: true,
    formData: { date: '2026-08-15', category: 'Utilities', item: 'Electricity Aug', amount: '2000000', paymentType: 'Cash' },
  });
  assert.equal(afterAmount.allocationPreview.allocations.reduce((s, a) => s + a.amount, 0), 2000000);
  assert.deepEqual(counts, { active: 2, pl: 0, build: 2 });

  // 5. Edit mode with fixedAllocationPonds (historical pond + overridden pond area)
  const fixedPonds = [
    { id: 'legacy-pond', pondName: 'Old-1', cycleId: 'c1', pondArea: 500 },
    { id: 'p0', pondName: 'B1-P1', cycleId: 'c1', pondArea: 1500 },
  ];
  const editRes = runRender({
    isModalOpen: true,
    fixedAllocationPonds: fixedPonds,
    formData: { date: '2026-08-15', category: 'Utilities', item: 'Edited', amount: '2000000', paymentType: 'Cash' },
  });
  assert.deepEqual(
    editRes.allocationPreview.allocations.map(a => [a.pondId, a.amount]),
    [['p0', 1500000], ['legacy-pond', 500000]],
  );
  assert.ok(editRes.selectableAreaPonds.some(p => p.id === 'legacy-pond'));
  assert.equal(editRes.selectableAreaPonds.find(p => p.id === 'p0').pondArea, 1500);

  // 6. Switch to Seed / PL (pl_quantity)
  const plIds = ['p0', 'p1'];
  const plQty = { p0: 100, p1: 300 };
  const plRes = runRender({
    isModalOpen: true,
    formData: { date: '2026-08-15', category: 'Seed / PL', item: 'Benur', amount: '1000000', paymentType: 'Cash' },
    selectedPlIds: plIds,
    plQuantities: plQty,
  });
  assert.equal(counts.pl, 1);
  assert.deepEqual(plRes.allocationPreview.allocations.map(a => a.amount), [250000, 750000]);

  // 7. Close modal again: zero additional calls
  const countsBeforeClose = { ...counts };
  runRender({ isModalOpen: false });
  assert.deepEqual(counts, countsBeforeClose);
});

test('FinancePage scopeRows batches expenses per call, preserves mixed income/expense order, and memoizes across renders', () => {
  const pageSource = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
  const start = pageSource.indexOf('  const scopeRows =');
  const end = pageSource.indexOf('  const handlePost =', start);
  assert.ok(start >= 0 && end > start, 'scopeRows block boundaries');
  const blockCode = ts.transpileModule(
    pageSource.slice(start, end) + '\nreturn { scopeRows, recentTransactions, filteredTransactions };',
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;

  const runtime = createStatefulMemoRuntime();
  let scopeCalls = 0;
  const trackedScope = (...args) => {
    scopeCalls++;
    return allocation.scopeExpenseRecords(...args);
  };

  const ponds = [
    { id: 'p1', pondName: 'A1', pondCycleId: 'pc1', cycleId: 'c1' },
    { id: 'p2', pondName: 'A2', pondCycleId: 'pc2', cycleId: 'c2' },
  ];
  const recent = [
    { id: 'inc-1', type: 'income', amount: 500, cycleId: 'c1' },
    { id: 'exp-1', type: 'expense', amount: 300, cycleId: '', pondAllocations: [{ pondId: 'p1', pondCycleId: 'pc1', amount: 100 }, { pondId: 'p2', pondCycleId: 'pc2', amount: 200 }] },
    { id: 'exp-drop', type: 'expense', amount: 200, cycleId: 'c2' },
    { id: 'inc-2', type: 'income', amount: 700, cycleId: 'c1' },
    { id: 'exp-2', type: 'expense', amount: 400, cycleId: 'c1' },
  ];
  const page = Array.from({ length: 50 }, (_, i) => ({
    id: `e-${i}`,
    type: 'expense',
    amount: 300,
    cycleId: '',
    pondAllocations: [
      { pondId: 'p1', pondCycleId: 'pc1', amount: 100 },
      { pondId: 'p2', pondCycleId: 'pc2', amount: 200 },
    ],
  }));
  const financeView = { recent, page };

  const runRender = (cycleScope, view = financeView) => {
    runtime.beginRender();
    const env = {
      useMemo: runtime.useMemo,
      useCallback: runtime.useCallback,
      scopeExpenseRecords: trackedScope,
      cycleScope,
      ponds,
      financeView: view,
    };
    return new Function(...Object.keys(env), blockCode)(...Object.values(env));
  };

  // First render for cycle c1
  const first = runRender('c1');
  assert.deepEqual(first.recentTransactions.map(r => [r.id, r.amount]), [
    ['inc-1', 500],
    ['exp-1', 100],
    ['inc-2', 700],
    ['exp-2', 400],
  ]);
  // Verify no internal tagging property leaked onto mixed output records
  for (const row of first.recentTransactions) {
    assert.ok(!Object.keys(row).some(k => k.startsWith('__')), `unexpected internal key in ${Object.keys(row)}`);
  }
  assert.equal(first.filteredTransactions.length, 50);
  assert.equal(first.filteredTransactions[0].amount, 100);
  assert.equal(first.filteredTransactions[0].billAmount, 300);
  // Batched: 1 call for recent + 1 call for page = 2 calls total (NOT 53 calls!)
  assert.ok(scopeCalls <= 2, `Expected batched scopeExpenseRecords calls (<= 2), got ${scopeCalls}`);

  // 20 re-renders with unchanged inputs: 0 extra calls and identical array references
  const callsAfterFirst = scopeCalls;
  for (let i = 0; i < 20; i++) {
    const next = runRender('c1');
    assert.equal(next.recentTransactions, first.recentTransactions);
    assert.equal(next.filteredTransactions, first.filteredTransactions);
  }
  assert.equal(scopeCalls - callsAfterFirst, 0, 'Unchanged re-renders must not recompute scopeRows');

  // Cycle scope 'all' returns exact rows with zero scoping overhead
  const allRes = runRender('all');
  assert.equal(allRes.filteredTransactions.length, 50);
  assert.equal(allRes.filteredTransactions[0].amount, 300);
});

test('FinancialReportsPage memoizes scopeExpenseRecords and filteredExpenses across unrelated re-renders', () => {
  const reportSource = fs.readFileSync(path.resolve(__dirname, '../reports/financial/page.tsx'), 'utf8');
  const start = reportSource.indexOf('  const scopedExpenses =');
  assert.ok(start >= 0, 'expected memoized scopedExpenses in financial/page.tsx');
  const end = reportSource.indexOf('  const cogsInput =', start);
  assert.ok(end > start, 'filteredExpenses/filteredRevenues block boundaries');
  const blockCode = ts.transpileModule(
    reportSource.slice(start, end) + '\nreturn { scopedExpenses, filteredExpenses, filteredRevenues };',
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;

  const runtime = createStatefulMemoRuntime();
  let scopeCalls = 0;
  const trackedScope = (...args) => {
    scopeCalls++;
    return allocation.scopeExpenseRecords(...args);
  };
  const ponds = [{ id: 'p1', pondName: 'A1', pondCycleId: 'pc1', cycleId: 'c1' }];
  const expenses = [
    { id: 'e1', date: '2026-08-10', amount: 500, cycleId: '', pondAllocations: [{ pondId: 'p1', pondCycleId: 'pc1', amount: 500 }] },
    { id: 'e2', date: '2026-09-10', amount: 300, cycleId: 'c1' },
  ];
  const revenues = [
    { id: 'r1', date: '2026-08-12', amount: 1000, cycleId: 'c1' },
  ];
  const company = { timeZone: 'Asia/Jakarta' };

  const runRender = (cycleScope, dateRange) => {
    runtime.beginRender();
    const env = {
      useMemo: runtime.useMemo,
      scopeExpenseRecords: trackedScope,
      isDateKeyInRange: farmDate.isDateKeyInRange,
      expenses,
      revenues,
      ponds,
      cycleScope,
      dateRange,
      company,
    };
    return new Function(...Object.keys(env), blockCode)(...Object.values(env));
  };

  const aug = { startDateKey: '2026-08-01', endDateKey: '2026-08-31' };
  const first = runRender('c1', aug);
  assert.equal(first.filteredExpenses.length, 1);
  assert.equal(first.filteredExpenses[0].id, 'e1');
  assert.equal(first.filteredRevenues.length, 1);
  assert.equal(scopeCalls, 1);

  // Unrelated re-renders (same cycleScope and dateRange): 0 recomputations
  for (let i = 0; i < 10; i++) {
    const next = runRender('c1', aug);
    assert.equal(next.filteredExpenses, first.filteredExpenses);
    assert.equal(next.filteredRevenues, first.filteredRevenues);
  }
  assert.equal(scopeCalls, 1);

  // Changing only dateRange does NOT even re-run scopeExpenseRecords!
  const sep = { startDateKey: '2026-09-01', endDateKey: '2026-09-30' };
  const second = runRender('c1', sep);
  assert.equal(second.filteredExpenses.length, 1);
  assert.equal(second.filteredExpenses[0].id, 'e2');
  assert.equal(scopeCalls, 1, 'dateRange change should reuse scopedExpenses without re-scoping');

  // Changing cycleScope re-runs scopeExpenseRecords once
  const third = runRender('all', sep);
  assert.equal(third.filteredExpenses.length, 1);
  assert.equal(scopeCalls, 2);
});

for (const screen of ['../reports/financial/page.tsx', '../../../../../app/financial-reports.tsx']) {
  test(screen + ' reuses pond totals only for inventory edits', () => {
    const { prepareProfitLoss } = require('../../../../../shared/financeReports.ts');
    const source = fs.readFileSync(path.resolve(__dirname, screen), 'utf8');
    const start = source.indexOf('  const cogsInput =');
    const end = source.indexOf('  const cogs = pl;', start);
    assert.ok(start >= 0 && end > start);
    const runtime = createStatefulMemoRuntime();
    const date = '2026-03-10';
    const env = {
      useMemo: runtime.useMemo, prepareProfitLoss, normalizeCategory: value => value,
      ponds: [{ id: 'p1', pondName: 'P1', cycleId: 'c1' }],
      cycles: [{ id: 'c1', cycleName: 'First' }], cycleScope: 'all', copy: text => text,
      expenses: [], revenues: [{ date, pondId: 'p1', amount: 100 }],
      harvests: [], harvestRecords: [], feeds: [], additives: [],
      company: { timeZone: 'Asia/Jakarta' },
      dateRange: { startDateKey: '2026-01-01', endDateKey: '2026-12-31' },
      openingInventory: 0, closingInventory: 0,
    };
    const block = new Function(...Object.keys(env),
      'const { startDateKey: cogsStartDateKey, endDateKey: cogsEndDateKey } = dateRange;\n'
      + source.slice(start, end) + '\nreturn pl;');
    function render(changes) {
      Object.assign(env, changes);
      runtime.beginRender();
      return block(...Object.values(env));
    }
    const first = render();
    const opening = render({ openingInventory: 12 });
    assert.equal(opening.details, first.details);
    assert.equal(opening.netProfit, 88);
    const closing = render({ closingInventory: 15 });
    assert.equal(closing.details, first.details);
    assert.equal(closing.netProfit, 103);
    assert.deepEqual(render({ openingInventory: 0, closingInventory: 0 }), first);
    if (screen.includes('page.tsx')) {
      assert.equal(render({ copy: () => 'Semua siklus' }).details.scopeLabel, 'Semua siklus');
    }
    assert.equal(render({ feeds: [{ usageHistory: [{ date, pondId: 'p1', totalCost: 20 }] }] }).netProfit, 80);
    assert.equal(render({ revenues: [{ date, pondId: 'p1', amount: 120 }] }).netProfit, 100);
    assert.equal(render({ cycleScope: 'c1' }).details.scopeLabel, 'First');
    assert.equal(render({ dateRange: { ...env.dateRange, endDateKey: '2026-02-28' } }).netProfit, 0);
  });
}

function overviewPage(size) {
  const records = Array.from({ length: size }, (_, i) => ({
    id: String(i), type: i % 2 ? 'expense' : 'income', amount: i % 2 ? 2 : 8,
    date: '2026-01-01', category: 'General', item: 'Entry ' + i,
  }));
  const view = {
    records, recentIds: ['income:0', 'expense:1'], pageIds: [], ponds: [],
    summary: { totalIncome: size * 4, totalExpense: size, profit: size * 3, count: size,
      incomeCount: size / 2, expenseCount: size / 2, months: [{ key: '2026-01', income: size * 4, expenses: size }] },
  };
  const requests = [];
  const h = createFinanceHookHarness(query => {
    requests.push(query);
    if (view.error) throw view.error;
    return view;
  });
  const cycles = { loading: true, data: [], error: null };
  const location = { search: '', hash: '' };
  const labels = new Proxy({}, { get: (_, key) => key });
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react: h.react, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/link': { __esModule: true, default: 'link' }, 'lucide-react': labels,
    '@/contexts/AuthContext': { useAuth: () => h.context },
    '@/contexts/LanguageContext': { useLanguage: () => ({ t: new Proxy({}, { get: () => labels }), currentLanguage: 'en' }) },
    '@/contexts/CurrencyContext': { useCurrency: () => ({ currencyConfig: {}, formatCurrency: n => '$' + n }) },
    '@/hooks/useFarmDateKey': { useFarmDateKey: () => '2026-01-01' },
    '@/hooks/useDashboardCopy': { useDashboardCopy: () => s => s, getFinanceBalanceMessage: (_, profit, count) => [profit, count].join('/') },
    '@/hooks/useFarmPermissions': { useFarmPermissions: () => key => hasFarmPermission(h.context.user, key, h.context.company.ownerId) },
    '@/hooks/useDashboardData': { useCompanyCycles: () => cycles, useDebouncedValue: s => s },
    '@/hooks/useWebFinanceView': { useWebFinanceView: h.useWebFinanceView },
    '@/lib/userError': { getUserErrorMessage: (_, fallback) => fallback },
    '../../../../../shared/useSaveOperation': { useSaveOperation: () => ({ save: { reset: () => true } }) },
    './finance.module.css': { __esModule: true, default: labels },
  };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const page = {};
  new Function('require', 'exports', 'window', 'document', code)(
    name => modules[name] ?? (name.includes('/shared/') ? require(name) : {}), page, { location },
    { addEventListener() {}, removeEventListener() {} },
  );
  const render = () => {
    const nodes = [];
    function visit(node) {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node?.props) return;
      nodes.push(node);
      visit(node.props.children);
    }
    visit(h.renderWithHooks(page.default));
    return nodes;
  };
  return { ...h, render, view, cycles, location, requests };
}

const overviewContent = nodes => JSON.stringify(nodes.find(n => n.props.className === 'balanceNote')
  ? nodes.slice(nodes.findIndex(n => n.props.className === 'balanceNote')) : []);
const controls = nodes => nodes.filter(n => ['button', 'select', 'link', 'form'].includes(n.type));

for (const size of [10, 5000]) {
  test('FinancePage shows only the complete all-history overview while cycles stall, size ' + size, async t => {
    const h = overviewPage(size);
    t.after(h.cleanup);
    assert.equal(overviewContent(h.render()), '[]');
    await h.flush();
    const early = h.render();
    assert.deepEqual(controls(early), []);
    const content = overviewContent(early);
    for (const expected of ['$' + size * 4, '$' + size, '$' + size * 3, '75.0%', 'Entry 0', 'Entry 1', size * 3 + '/' + size]) {
      assert.ok(content.includes(JSON.stringify(expected)), expected);
    }
    assert.equal(overviewContent(h.render()), content);
    h.cycles.data = [{ id: 'c1', cycleName: 'Cycle 1', status: 'active' }];
    h.cycles.loading = false;
    const ready = h.render();
    assert.equal(overviewContent(ready), content);
    assert.ok(ready.some(n => n.props['aria-label'] === 'Add finance input'));
    ready.find(n => n.type === 'select').props.onChange({ target: { value: 'c1' } });
    assert.equal(overviewContent(h.render()), '[]');
    h.cycles.loading = true;
    await h.flush();
    assert.equal(overviewContent(h.render()), '[]');
    h.cycles.loading = false;
    assert.equal(h.requests.at(-1).scope, 'c1');
    assert.equal(h.render().find(n => n.type === 'select').props.value, 'c1');
  });
}

test('FinancePage drops the old overview immediately on company, role and permission changes', async t => {
  const h = overviewPage(10);
  t.after(h.cleanup);
  const { company, user } = h.context;
  h.render();
  await h.flush();
  assert.match(overviewContent(h.render()), /Entry 0/);
  company.id = 'other';
  company.ownerId = 'other-owner';
  assert.equal(overviewContent(h.render()), '[]');
  user.companyId = company.id;
  user.role = 'technician';
  user.permissionOverrides = { viewFinance: true };
  h.view.records = [{ ...h.view.records[0], item: 'Other farm' }];
  assert.equal(overviewContent(h.render()), '[]');
  await h.flush();
  assert.match(overviewContent(h.render()), /Other farm/);
  h.cycles.loading = false;
  assert.ok(!h.render().some(n => n.props['aria-label'] === 'Add finance input'));
  h.cycles.loading = true;
  user.permissionOverrides = {};
  assert.ok(h.render().some(n => n.props.children === 'accessDenied'));
  assert.equal(overviewContent(h.render()), '[]');
  user.role = 'manager';
  assert.equal(overviewContent(h.render()), '[]');
  await h.flush();
  assert.match(overviewContent(h.render()), /Other farm/);
  user.founderAccessSuspended = true;
  assert.equal(overviewContent(h.render()), '[]');
});

test('FinancePage keeps links, open forms and filtered ledgers behind cycle readiness', async t => {
  const h = overviewPage(10);
  t.after(h.cleanup);
  h.location.search = '?cycle=c1';
  h.render();
  await h.flush();
  assert.equal(overviewContent(h.render()), '[]');
  h.location.search = '';
  h.location.hash = '#income';
  assert.equal(overviewContent(h.render()), '[]');
  h.location.hash = '';
  h.cycles.loading = false;
  h.render().find(n => n.props['aria-label'] === 'Add finance input').props.onClick();
  h.render().find(n => n.props.role === 'menuitem').props.onClick();
  h.cycles.loading = true;
  assert.deepEqual(controls(h.render()), []);
  assert.equal(overviewContent(h.render()), '[]');
  h.cycles.loading = false;
  h.render().find(n => n.props.children === 'cancel').props.onClick();
  h.render().filter(n => n.props['aria-pressed'] !== undefined)[1].props.onClick();
  h.render();
  await h.flush();
  h.render().find(n => n.type === 'input').props.onChange({ target: { value: 'feed' } });
  h.cycles.loading = true;
  h.render();
  await h.flush();
  assert.equal(h.requests.at(-1).type, 'income');
  assert.equal(h.requests.at(-1).search, 'feed');
  assert.equal(overviewContent(h.render()), '[]');
  h.cycles.loading = false;
  assert.equal(h.render().find(n => n.type === 'input').props.value, 'feed');
});

test('FinancePage handles failed finance, retry, cycle failure and recovery', async t => {
  const h = overviewPage(10);
  t.after(h.cleanup);
  h.view.error = new Error('failed');
  h.render();
  await h.flush();
  const failed = h.render();
  assert.equal(overviewContent(failed), '[]');
  delete h.view.error;
  failed.find(n => n.props.children === 'Try again').props.onClick();
  await h.flush();
  const recovered = overviewContent(h.render());
  assert.match(recovered, /Entry 0/);
  h.cycles.loading = false;
  h.cycles.error = new Error('failed');
  const unavailable = h.render();
  assert.ok(unavailable.some(n => n.props.role === 'alert'));
  assert.deepEqual(controls(unavailable), []);
  assert.equal(overviewContent(unavailable), recovered);
  h.cycles.error = null;
  assert.ok(controls(h.render()).length);
  assert.equal(overviewContent(h.render()), recovered);
});

test('FinancePage waits for refreshed totals and recent rows together while cycles stall', async t => {
  const h = overviewPage(10);
  t.after(h.cleanup);
  h.render();
  await h.flush();
  assert.match(overviewContent(h.render()), /Entry 0/);
  h.revisions.webFinanceRevision++;
  h.view.records = [];
  h.view.recentIds = [];
  h.view.summary = { count: 0, incomeCount: 0, expenseCount: 0, totalIncome: 0, totalExpense: 0, profit: 0, months: [] };
  assert.equal(overviewContent(h.render()), '[]');
  await h.flush();
  const refreshed = overviewContent(h.render());
  assert.doesNotMatch(refreshed, /Entry 0|\$40/);
  assert.match(refreshed, /noDataMonthly/);
  assert.match(refreshed, /\$0/);
  h.cycles.loading = false;
  assert.equal(overviewContent(h.render()), refreshed);
});

test('FinancePage keeps unavailable totals behind the normal loading gate', async t => {
  const h = overviewPage(10);
  t.after(h.cleanup);
  h.view.summary.totalIncome = null;
  h.view.summary.profit = null;
  h.render();
  await h.flush();
  assert.equal(overviewContent(h.render()), '[]');
  h.cycles.loading = false;
  assert.match(overviewContent(h.render()), /Totals are unavailable/);
});
