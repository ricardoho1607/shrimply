import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProductionAllocation, getActiveExpensePonds, getPlExpensePonds, productionExpenseFields, savedAllocationPonds, scopeExpenseRecords, scopeExpenseRecordsForPond, scopeExpenseRecordsForPonds, allocationCycleId, expenseMatchesCycle, productionAllocationMethod, hasValidExpenseAllocations, type AllocatedExpense, type ExpensePond } from './financeExpenseAllocation';
import type { FinancePondRecord } from './financeCycleAllocation';
import { monetaryValue } from './financeIntegrity';
import { buildCogsReport } from './cogsReport';
import { buildProfitLoss, buildConfirmedCashFlow, prepareProfitLoss } from './financeReports';
import { buildPondProfitabilityCostSnapshot } from './harvestProfitability';
import { transactionOpeningPosition } from './reportingIntegrity';

const cycles = [{ id: 'c1', cycleName: 'Cycle A', status: 'active' }, { id: 'c2', cycleName: 'Cycle B', status: 'stocking' }];
const ponds: ExpensePond[] = [
  { id: 'p1', pondName: 'A1', pondCycleId: 'pc1', blockId: 'a', blockName: 'A', cycleId: 'c1', cycleName: 'Cycle A', pondArea: 1000, initialPopulation: 200000, cycleStatus: 'active', docStart: '2026-09-01' },
  { id: 'p2', pondName: 'B1', pondCycleId: 'pc2', blockId: 'b', blockName: 'B', cycleId: 'c2', cycleName: 'Cycle B', pondArea: 3000, initialPopulation: 300000, cycleStatus: 'active', docStart: '2026-09-01' },
];
const reportInput = { ponds: ponds.map(pond => ({ ...pond, cycleId: pond.cycleId || undefined, cycleName: pond.cycleName || undefined })), expenses: [], revenues: [], feedUsage: [], additiveUsage: [], harvests: [], cycleScope: 'all', scopeLabel: 'All', startDateKey: '2026-09-01', endDateKey: '2026-09-30', normalizeCategory: (category: string) => category };

test('supplier credits change the bill balance and confirmed refunds enter cash flow once', () => {
  const purchase = { id: 'bill', date: '2026-09-04', category: 'Feed', amount: 200, reference: 'INVENTORY-feed-f1-s1',
    supplierReturnApplied: 30, settlements: [{ id: 'paid', date: '2026-09-09', amount: 170 }] };
  const credit = { id: 'credit', date: '2026-09-06', category: 'Feed', amount: -30,
    reference: 'INVENTORY-RETURN-f1-r1', supplierRefundAmount: 0 };
  const refund = { ...credit, id: 'refund', date: '2026-09-12', amount: -10,
    reference: 'INVENTORY-RETURN-f1-r2', supplierRefundAmount: 10 };
  const expenses = [purchase, credit, refund];
  const cash = buildConfirmedCashFlow({ ...reportInput, expenses });
  assert.equal(cash.operating.paymentToSuppliers, 170);
  assert.equal(cash.operating.otherOperatingCash, 10);
  assert.equal(cash.invalidCount, 0);
  assert.equal(cash.unconfirmedCount, 0);
  assert.equal(buildConfirmedCashFlow({ ...reportInput, expenses, startDateKey: '2026-09-13' }).openingBalance, -160);
  assert.equal(buildProfitLoss({ ...reportInput, expenses }).totalCOGS, 0);
  assert.equal(scopeExpenseRecords(expenses, 'all', ponds).reduce((sum, entry) => sum + entry.amount, 0), 160);
});

test('PLN example includes twelve stocked ponds across two blocks and balances whole rupiah', () => {
  const farm: ExpensePond[] = ['a', 'b'].flatMap((block, index) => Array.from({ length: 8 }, (_, pondIndex) => ({ id: `${block}${pondIndex}`, pondName: `${block}${pondIndex}`, blockId: block, cycleId: cycles[index].id, cycleStatus: pondIndex < 6 ? 'active' : 'ended', pondArea: 5000, docStart: '2026-09-01' })));
  const targets = getActiveExpensePonds(farm, cycles, '2026-09-10');
  const result = buildProductionAllocation(80000000, 'active_pond_area', targets, {}, 0);
  assert.equal(targets.length, 12); assert.equal(result.blockCount, 2); assert.equal(result.totalBasis, 60000);
  assert.equal(result.rate, 80000000 / 60000);
  assert.equal(result.allocations.reduce((sum, row) => sum + row.amount, 0), 80000000);
  assert(result.allocations.every(row => Number.isInteger(row.amount)));
  assert.equal(result.allocations.filter(row => row.amount === 6666667).length, 8);
});

test('area shares use pond area rather than equal blocks, and exclude ended, future and closed cycles', () => {
  const farm = [...ponds, { ...ponds[0], id: 'ended', cycleStatus: 'ended' }, { ...ponds[0], id: 'future', docStart: '2026-10-01' }, { ...ponds[0], id: 'closed', cycleId: 'closed' }];
  const targets = getActiveExpensePonds(farm, [...cycles, { id: 'closed', cycleName: 'Old', status: 'closed' }], '2026-09-10');
  assert.deepEqual(targets.map(pond => pond.id), ['p1', 'p2']);
  assert.deepEqual(buildProductionAllocation(800, 'active_pond_area', targets).allocations.map(row => row.amount), [200, 600]);
  assert.equal(buildProductionAllocation(800, 'active_pond_area', [{ ...ponds[0], pondArea: undefined }]).error, 'missingArea');
  assert.equal(buildProductionAllocation(800, 'active_pond_area', []).error, 'noPonds');
});

test('explicit selection can allocate a preparation expense to a future-stocked pond', () => {
  const future = { ...ponds[0], id: 'future', docStart: '2026-10-01' };
  const candidates = getActiveExpensePonds([...ponds, future], cycles, '9999-12-31');
  assert.equal(getActiveExpensePonds([future], cycles, '2026-09-10').length, 0);
  const selected = candidates.filter(pond => pond.id === 'future');
  const preview = buildProductionAllocation(800, 'active_pond_area', selected);
  assert.deepEqual(preview.allocations.map(row => [row.pondId, row.amount]), [['future', 800]]);
  assert(hasValidExpenseAllocations({ amount: 800, ...productionExpenseFields(preview, 'active_pond_area', 'IDR', 0) }));
});

test('PL uses only selected ponds and recorded quantities, with explicit valid invoice overrides', () => {
  assert.deepEqual(buildProductionAllocation(10000000, 'pl_quantity', ponds).allocations.map(row => row.amount), [4000000, 6000000]);
  assert.deepEqual(buildProductionAllocation(10000000, 'pl_quantity', ponds, { p1: '100000', p2: '100000' }).allocations.map(row => row.amount), [5000000, 5000000]);
  assert.equal(buildProductionAllocation(10000000, 'pl_quantity', [ponds[1]]).allocations[0].amount, 10000000);
  for (const value of ['', 'bad', '0', '-1', '1.5']) assert.equal(buildProductionAllocation(100, 'pl_quantity', [ponds[0]], { p1: value }).error, 'missingQuantity');
  assert.equal(buildProductionAllocation(100, 'pl_quantity', [{ ...ponds[0], initialPopulation: undefined }]).error, 'missingQuantity');
  assert.equal(getPlExpensePonds([{ ...ponds[0], cycleStatus: 'ended' }], cycles, '2026-09-10').length, 1, 'invoices can target documented earlier stockings');
});

test('each new category selects its intended method across supported languages', () => {
  for (const category of ['Utilities', 'Salary', 'Consumption', 'Solar', 'Bensin', 'Gaji', 'Konsumsi', 'แรงงาน', 'Tiện ích']) assert.equal(productionAllocationMethod(category), 'active_pond_area', category);
  for (const category of ['Seed / PL', 'Bibit / PL', '虾苗 / PL']) assert.equal(productionAllocationMethod(category), 'pl_quantity', category);
  assert.equal(productionAllocationMethod('Company-wide expense'), null);
  assert.equal(productionAllocationMethod('Equipment'), null);
});

test('expense ledger, HPP and P&L scope shared bills to the exact stored cycle shares', () => {
  const preview = buildProductionAllocation(800, 'active_pond_area', ponds);
  const expense = { id: 'pln', amount: 800, category: 'Utilities', date: '2026-09-10', ...productionExpenseFields(preview, 'active_pond_area', 'IDR', 0) };
  assert.equal(expense.cycleId, ''); assert(hasValidExpenseAllocations(expense));
  for (const [cycleScope, amount] of [['all', 800], ['c1', 200], ['c2', 600]] as const) {
    const input = { ...reportInput, expenses: [expense], cycleScope };
    const cogs = buildCogsReport(input);
    const pl = buildProfitLoss(input);
    assert.equal(cogs.totalProductionCost, amount); assert.equal(cogs.details.unallocatedCost, 0);
    assert.equal(cogs.details.pondRows.reduce((sum, row) => sum + row.total, 0), amount);
    assert.equal(pl.totalCOGS, amount); assert.equal(pl.totalOPEX, 0); assert.equal(pl.netProfit, -amount);
    assert.equal(scopeExpenseRecords([expense], cycleScope, ponds)[0].amount, amount);
  }
  assert.equal(scopeExpenseRecords([expense], 'unrelated', ponds).length, 0);
  assert.equal(transactionOpeningPosition({ expenses: [expense], revenues: [], cycleScope: 'c1', startDateKey: '2026-10-01' }), -200);
  const paid = { ...expense, settlements: [{ id: 'payment', amount: 800, date: '2026-09-11' }] };
  assert.equal(buildConfirmedCashFlow({ expenses: [paid], revenues: [], startDateKey: '2026-09-01', endDateKey: '2026-09-30', normalizeCategory: (value: string) => value }).operating.paymentForExpenses, 800, 'the cash invoice is paid once at company level');
});

test('saved shares survive harvests and PL remains a one-time projection cost', () => {
  const area = buildProductionAllocation(800, 'active_pond_area', ponds);
  const seed = buildProductionAllocation(10000000, 'pl_quantity', ponds);
  const expenses = [
    { id: 'utilities', date: '2026-09-10', category: 'Utilities', amount: 800, ...productionExpenseFields(area, 'active_pond_area', 'USD', 2) },
    { id: 'seed', date: '2026-09-01', category: 'Seed / PL', amount: 10000000, ...productionExpenseFields(seed, 'pl_quantity', 'IDR', 0) },
  ];
  const changed = ponds.map(pond => ({ ...pond, cycleStatus: 'ended', cycleEndedAt: '2026-09-04', pondArea: 99999 }));
  const snapshot = buildPondProfitabilityCostSnapshot({ pond: changed[0], ponds: changed, feeds: [], additives: [], expenses, startDate: '2026-09-01', endDate: '2026-09-30' });
  assert.equal(snapshot.costsToDate.generalExpenses, 200); assert.equal(snapshot.costsToDate.other, 4000000);
  assert.equal(snapshot.projectedDailyGeneralExpense, 6.67);
  assert.equal(savedAllocationPonds(expenses[0])![0].pondArea, 1000);
  assert.deepEqual(buildProductionAllocation(1200, 'active_pond_area', savedAllocationPonds(expenses[0])!).allocations.map(row => row.amount), [300, 900], 'editing the amount preserves the saved area basis');
  assert.equal(buildCogsReport({ ...reportInput, expenses }).totalProductionCost, 10000800);
});

test('invalid saved allocations stay visible as reconciliation errors rather than duplicate or guessed cost', () => {
  const preview = buildProductionAllocation(800, 'active_pond_area', ponds);
  const expense = { amount: 800, category: 'Utilities', date: '2026-09-10', ...productionExpenseFields(preview, 'active_pond_area', 'USD', 2), pondAllocations: [{ ...preview.allocations[0], amount: 900 }] };
  assert.equal(hasValidExpenseAllocations(expense), false);
  assert(Number.isNaN(scopeExpenseRecords([expense], 'c1', ponds)[0].amount));
  const report = buildCogsReport({ ...reportInput, expenses: [expense] });
  assert.equal(report.totalProductionCost, 800); assert.equal(report.details.unallocatedCost, 800);
  assert.equal(buildCogsReport({ ...reportInput, cycleScope: 'c1', expenses: [expense] }).details.missingCostCount, 1);
});

test('a damaged production invoice without its required snapshot cannot become guessed pond cost or duplicate overhead', () => {
  const expense = { id: 'damaged', date: '2026-09-10', amount: 800, category: 'Utilities', allocationMethod: 'active_pond_area', pondAllocations: [] };
  const pl = buildProfitLoss({ ...reportInput, expenses: [expense] });
  assert.equal(pl.totalCOGS, 800); assert.equal(pl.totalOPEX, 0); assert.equal(pl.details.unallocatedCost, 800); assert.equal(pl.details.missingCostCount, 1);
  const snapshot = buildPondProfitabilityCostSnapshot({ pond: ponds[0], ponds, feeds: [], additives: [], expenses: [expense], startDate: '2026-09-01', endDate: '2026-09-30' });
  assert.equal(snapshot.costsToDate.generalExpenses, null);
  assert(snapshot.warnings.some(warning => warning.includes('could not be allocated')));
});

test('legacy cycle allocations and company overhead keep their original report treatment', () => {
  const expenses = [{ date: '2026-09-10', amount: 60, category: 'Company-wide expense' }, { date: '2026-09-10', amount: 40, category: 'Utilities', cycleId: 'c1' }];
  const pl = buildProfitLoss({ ...reportInput, expenses });
  assert.equal(pl.totalCOGS, 40); assert.equal(pl.totalOPEX, 60);
  assert.equal(pl.details.unallocatedCost, 40);
});

function referenceScopeExpenseRecordsForPond<T extends AllocatedExpense>(records: T[], cycleId: string, pond: FinancePondRecord, allPonds: FinancePondRecord[] = []): (T & { billAmount?: number })[] {
  return records.filter(record => expenseMatchesCycle(record, cycleId, allPonds)).flatMap(record => {
    const rows = record.pondAllocations || [];
    if (rows.length) {
      const matching = rows.filter(row => allocationCycleId(row, record, allPonds) === cycleId && (row.pondCycleId ? row.pondCycleId === (pond.pondCycleId || pond.id) : row.pondId === pond.id));
      if (!matching.length) return [];
      const amount = hasValidExpenseAllocations(record) ? Math.round(matching.reduce((sum, row) => sum + Number(row.amount), 0) * 100) / 100 : Number.NaN;
      return [{ ...record, amount, billAmount: monetaryValue(record.amount) ?? Number.NaN }];
    }
    const matches = record.pondCycleId ? record.pondCycleId === (pond.pondCycleId || pond.id) : record.pondId === pond.id;
    return matches ? [{ ...record, amount: monetaryValue(record.amount) ?? Number.NaN }] : [];
  });
}

function referenceScopeExpenseRecordsForPonds<T extends AllocatedExpense>(records: T[], cycleId: string, selectedPonds: FinancePondRecord[], allPonds: FinancePondRecord[] = []): (T & { billAmount?: number })[] {
  const uniquePonds = [...new Map(selectedPonds.map(pond => [pond.id, pond])).values()];
  return records.flatMap(record => {
    const shares = uniquePonds.flatMap(pond => referenceScopeExpenseRecordsForPond([record], cycleId, pond, allPonds));
    return shares.length ? [{ ...record, amount: shares.reduce((sum, share) => sum + Number(share.amount), 0), billAmount: monetaryValue(record.amount) ?? Number.NaN }] : [];
  });
}

test('scopeExpenseRecordsForPonds and scopeExpenseRecordsForPond match reference behavior across edge cases', () => {
  const allPonds: FinancePondRecord[] = [
    { id: 'p1', pondName: 'P1', pondCycleId: 'run1', cycleId: 'c1' },
    { id: 'p2', pondName: 'P2', pondCycleId: 'run2', cycleId: 'c1' },
    { id: 'p3', pondName: 'P3', pondCycleId: 'run3', cycleId: 'c1' },
    { id: 'p4', pondName: 'P4', cycleId: 'c1' },
    { id: 'p5', pondName: 'P5', pondCycleId: 'run2', cycleId: 'c1' }, // shares pondCycleId with p2
    { id: 'p6', pondName: 'P6', pondCycleId: 'run6', cycleId: 'c2' },
    { id: 'p1', pondName: 'P1 duplicate later', pondCycleId: 'run1', cycleId: 'c2' }, // duplicate in ponds; first must win
  ];

  const records: (AllocatedExpense & { id: string })[] = [
    // 1. Per-pond rounding parity: 3-decimal valid shares sum to 1.00, but each pond rounds to 0.33 -> 0.99
    {
      id: 'rounding-3dec',
      amount: 1,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 0.334 },
        { pondId: 'p2', pondCycleId: 'run2', cycleId: 'c1', amount: 0.333 },
        { pondId: 'p3', pondCycleId: 'run3', cycleId: 'c1', amount: 0.333 },
      ],
    },
    // 2. Order-sensitive floating-point sum (0.1 + 0.2 + 0.3 vs 0.3 + 0.2 + 0.1)
    {
      id: 'fp-order',
      amount: 0.6,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 0.1 },
        { pondId: 'p2', pondCycleId: 'run2', cycleId: 'c1', amount: 0.2 },
        { pondId: 'p3', pondCycleId: 'run3', cycleId: 'c1', amount: 0.3 },
      ],
    },
    // 3. Mixed legacy pondId + pondCycleId rows matching the same pond (sums before per-pond rounding)
    {
      id: 'mixed-same-pond',
      amount: 20.01,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 10.004 },
        { pondId: 'p1', cycleId: 'c1', amount: 10.004 },
      ],
    },
    // 4. Old pondCycleId on same physical pond must not match current run
    {
      id: 'stale-run',
      amount: 50,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1-old', cycleId: 'c1', amount: 50 },
      ],
    },
    // 5. Missing cycleId on both record and rows -> falls back to ponds lookup (first pond wins)
    {
      id: 'fallback-cycle',
      amount: 90,
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', amount: 30 },
        { pondId: 'p4', amount: 20 },
        { pondId: 'p6', pondCycleId: 'run6', amount: 40 },
      ],
    },
    // 6. Invalid allocation total propagates NaN when matched
    {
      id: 'invalid-total',
      amount: 100,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 40 },
        { pondId: 'p2', pondCycleId: 'run2', cycleId: 'c1', amount: 50 },
      ],
    },
    // 7. Invalid record amount propagates NaN to both amount and billAmount
    {
      id: 'invalid-bill-amount',
      amount: 'bad',
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 10 },
      ],
    },
    // 8. Zero-amount allocation row still includes the record
    {
      id: 'zero-share',
      amount: 10,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'run1', cycleId: 'c1', amount: 0 },
        { pondId: 'p3', pondCycleId: 'run3', cycleId: 'c1', amount: 10 },
      ],
    },
    // 9. Direct unallocated record by pondId (positive, negative, invalid, fallback cycle)
    { id: 'direct-p1', amount: 25, cycleId: 'c1', pondId: 'p1' },
    { id: 'direct-credit', amount: -15, cycleId: 'c1', pondId: 'p1' },
    { id: 'direct-invalid', amount: null, cycleId: 'c1', pondId: 'p1' },
    { id: 'direct-fallback-cycle', amount: 12, pondId: 'p4' },
    { id: 'direct-shared-run', amount: 40, cycleId: 'c1', pondId: 'p2', pondCycleId: 'run2' },
    { id: 'direct-other-cycle', amount: 70, cycleId: 'c2', pondId: 'p6', pondCycleId: 'run6' },
    { id: 'unassigned-company', amount: 500, cycleId: 'c1' },
    // 10. Allocation row literally tagged with cycleId 'all'
    {
      id: 'literal-all-cycle',
      amount: 15,
      cycleId: 'all',
      pondAllocations: [{ pondId: 'p1', pondCycleId: 'run1', cycleId: 'all', amount: 15 }],
    },
  ];

  const selectionCases: { name: string; cycleId: string; selected: FinancePondRecord[] }[] = [
    { name: 'empty selection', cycleId: 'c1', selected: [] },
    { name: 'single pond', cycleId: 'c1', selected: [allPonds[0]] },
    { name: 'reversed order for FP parity', cycleId: 'c1', selected: [allPonds[2], allPonds[1], allPonds[0]] },
    { name: 'duplicate pond.id keeps first position and last object', cycleId: 'c1', selected: [{ id: 'p1', pondName: 'P1 old', pondCycleId: 'stale', cycleId: 'c1' }, allPonds[2], allPonds[0]] },
    { name: 'shared pondCycleId across two selected ponds', cycleId: 'c1', selected: [allPonds[1], allPonds[4]] },
    { name: 'mixed legacy pond without pondCycleId', cycleId: 'c1', selected: [allPonds[0], allPonds[3]] },
    { name: 'cycle all scope', cycleId: 'all', selected: [allPonds[0], allPonds[5]] },
    { name: 'cycle c2 scope', cycleId: 'c2', selected: [allPonds[0], allPonds[5]] },
  ];

  for (const { name, cycleId, selected } of selectionCases) {
    const actual = scopeExpenseRecordsForPonds(records, cycleId, selected, allPonds);
    const expected = referenceScopeExpenseRecordsForPonds(records, cycleId, selected, allPonds);
    assert.deepStrictEqual(actual, expected, `scopeExpenseRecordsForPonds mismatch for ${name}`);
    assert.equal(actual.length, expected.length, name);
    for (let i = 0; i < expected.length; i++) {
      assert.equal(Object.is(actual[i].amount, expected[i].amount), true, `${name} [${expected[i].id}] exact bit parity`);
      assert.equal(Object.is(actual[i].billAmount, expected[i].billAmount), true, `${name} [${expected[i].id}] billAmount parity`);
    }
  }

  for (const cycleId of ['c1', 'c2', 'all']) {
    for (const pond of allPonds.slice(0, 6)) {
      const actual = scopeExpenseRecordsForPond(records, cycleId, pond, allPonds);
      const expected = referenceScopeExpenseRecordsForPond(records, cycleId, pond, allPonds);
      assert.deepStrictEqual(actual, expected, `scopeExpenseRecordsForPond mismatch for ${pond.id} in ${cycleId}`);
    }
  }
});

test('scopeExpenseRecordsForPonds scans allocations and validates invoices once per bill rather than once per selected pond', () => {
  const pondCount = 60;
  const selectedCount = 30;
  const billCount = 10;
  let rowAmountReads = 0;
  let pondLookupReads = 0;

  const basePonds: FinancePondRecord[] = Array.from({ length: pondCount }, (_, i) => {
    const raw = { id: `p${i}`, pondName: `Pond ${i}`, pondCycleId: `run${i}`, cycleId: 'c1' };
    return new Proxy(raw, {
      get(target, prop, receiver) {
        if (prop === 'cycleId') pondLookupReads++;
        return Reflect.get(target, prop, receiver);
      },
    });
  });

  const bills: AllocatedExpense[] = Array.from({ length: billCount }, (_, b) => ({
    amount: pondCount * 10,
    cycleId: 'c1',
    allocationMethod: 'active_pond_area',
    pondAllocations: basePonds.map((p) => {
      const row = { pondId: p.id, pondCycleId: p.pondCycleId!, cycleId: 'c1', amount: 10 };
      return new Proxy(row, {
        get(target, prop, receiver) {
          if (prop === 'amount') rowAmountReads++;
          return Reflect.get(target, prop, receiver);
        },
      });
    }),
  }));

  const selected = basePonds.slice(0, selectedCount);
  const scoped = scopeExpenseRecordsForPonds(bills, 'c1', selected, basePonds);
  assert.equal(scoped.length, billCount);
  assert.equal(scoped[0].amount, selectedCount * 10);
  // Each bill has 60 rows: scanning once to match + validating once reads row.amount at most 2 * billCount * pondCount times.
  // Original O(E * P * A) code reads row.amount > billCount * selectedCount * pondCount (18,000+).
  assert.ok(rowAmountReads <= billCount * pondCount * 2, `expected O(E * A) row.amount reads (<= ${billCount * pondCount * 2}), got ${rowAmountReads}`);
  assert.equal(pondLookupReads, 0, 'cycleId present on bills/rows should avoid scanning ponds');

  // Legacy bills without cycleId on record or rows must index ponds at most once (<= pondCount reads), not per row per pond.
  let legacyPondReads = 0;
  const legacyPonds: FinancePondRecord[] = Array.from({ length: pondCount }, (_, i) => {
    const raw = { id: `p${i}`, pondName: `Pond ${i}`, pondCycleId: `run${i}`, cycleId: 'c1' };
    return new Proxy(raw, {
      get(target, prop, receiver) {
        if (prop === 'cycleId') legacyPondReads++;
        return Reflect.get(target, prop, receiver);
      },
    });
  });
  const legacyBills: AllocatedExpense[] = Array.from({ length: billCount }, () => ({
    amount: pondCount * 10,
    pondAllocations: legacyPonds.map((p) => ({ pondId: p.id, pondCycleId: p.pondCycleId!, amount: 10 })),
  }));
  const legacyScoped = scopeExpenseRecordsForPonds(legacyBills, 'c1', legacyPonds.slice(0, selectedCount), legacyPonds);
  assert.equal(legacyScoped.length, billCount);
  assert.equal(legacyScoped[0].amount, selectedCount * 10);
  assert.ok(legacyPondReads <= pondCount, `expected ponds indexed at most once (<= ${pondCount} reads), got ${legacyPondReads}`);
});

test('prepared profit and loss isolates carry-forward edits and preserves ledger totals', () => {
  const date = '2026-09-10';
  const input = {
    ...reportInput,
    expenses: [
      { date, category: 'Labor', pondId: 'p1', amount: 80 },
      { date, category: 'Office', amount: 10 },
      { date, category: 'Taxes', amount: 5 },
      { date, category: 'Equipment', amount: 1000 },
    ],
    feedUsage: [{ date, pondId: 'p1', totalCost: 20 }],
    revenues: [{ date, category: 'Sales', pondId: 'p1', amount: 250 }],
  };
  const calculate = prepareProfitLoss(input);
  const base = calculate();
  assert.equal(base.totalProductionCost, 100);
  assert.equal(base.excludedCapital, 1000);
  assert.equal(base.totalOPEX, 10);
  assert.equal(base.totalOtherExpenses, 5);
  const key = 'Production carry-forward adjustment';
  for (const [opening, closing] of [[12.5, 0], [0, 180], [5, 5], [2, 3], [0, 0]]) {
    const report = calculate(opening, closing);
    const adjustment = opening - closing;
    assert.equal(report.totalCOGS, 100 + adjustment);
    assert.equal(report.grossProfit, 150 - adjustment);
    assert.equal(report.operatingIncome, 140 - adjustment);
    assert.equal(report.netProfit, 135 - adjustment);
    for (const field of ['expenseBreakdown', 'cogsBreakdown'] as const) {
      assert.notEqual(report[field], base[field]);
      assert.deepEqual(report[field], opening || closing ? { ...base[field], [key]: adjustment } : base[field]);
      assert.equal(Object.hasOwn(base[field], key), false);
    }
    assert.deepEqual(report, buildProfitLoss(input, opening, closing));
  }
  assert.deepEqual(calculate(), base);
});
