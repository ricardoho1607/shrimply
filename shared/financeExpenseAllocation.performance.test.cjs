const assert = require('node:assert/strict');
const test = require('node:test');
require('../scripts/register-typescript.cjs');
const {
  buildProductionAllocation,
  getActiveExpensePonds,
  getPlExpensePonds,
  scopeExpenseRecords,
  hasValidExpenseAllocations,
  allocationCycleId,
  expenseMatchesCycle,
  expenseAmountForCycle,
} = require('./financeExpenseAllocation.ts');
const { monetaryValue } = require('./financeIntegrity.ts');

function naiveScopeExpenseRecords(records, cycleId, ponds = []) {
  if (cycleId === 'all') return records;
  return records
    .filter(record => expenseMatchesCycle(record, cycleId, ponds))
    .map(record => ({
      ...record,
      amount: expenseAmountForCycle(record, cycleId, ponds) ?? Number.NaN,
      billAmount: monetaryValue(record.amount) ?? Number.NaN,
    }));
}

function naiveSortPonds(ponds) {
  return [...ponds].sort((a, b) =>
    String(a.blockName || '').localeCompare(String(b.blockName || ''), undefined, { numeric: true })
    || a.pondName.localeCompare(b.pondName, undefined, { numeric: true })
    || a.id.localeCompare(b.id));
}

function assertScopedEqual(actual, expected, label) {
  assert.equal(actual.length, expected.length, `${label}: length`);
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i];
    const e = expected[i];
    assert.deepEqual(Object.keys(a).sort(), Object.keys(e).sort(), `${label}[${i}] keys`);
    for (const key of Object.keys(e)) {
      if (Number.isNaN(e[key])) {
        assert.ok(Number.isNaN(a[key]), `${label}[${i}].${key} expected NaN, got ${a[key]}`);
      } else {
        assert.deepEqual(a[key], e[key], `${label}[${i}].${key}`);
      }
    }
  }
}

test('sortPonds preserves exact numeric block/pond/id ordering without per-compare localeCompare', () => {
  const cycles = [
    { id: 'c1', cycleName: 'Cycle 1', status: 'active' },
    { id: 'c2', cycleName: 'Cycle 2', status: 'closed' },
  ];
  const unsortedPonds = [
    { id: 'p10', pondName: 'P10', blockName: 'Block 2', cycleId: 'c1', pondArea: 1000, initialPopulation: 100000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p2', pondName: 'P2', blockName: 'Block 10', cycleId: 'c1', pondArea: 1200, initialPopulation: 120000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p1b', pondName: 'P1', blockName: 'Block 2', cycleId: 'c1', pondArea: 1000, initialPopulation: 100000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p1a', pondName: 'P1', blockName: 'Block 2', cycleId: 'c1', pondArea: 1000, initialPopulation: 100000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p9', pondName: 'P9', blockName: 'Block 2', cycleId: 'c1', pondArea: 1000, initialPopulation: 100000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p0', pondName: 'P1', blockName: '', cycleId: 'c1', pondArea: 800, initialPopulation: 80000, cycleStatus: 'active', docStart: '2026-08-01' },
    { id: 'p-closed', pondName: 'P3', blockName: 'Block 1', cycleId: 'c2', pondArea: 1000, initialPopulation: 100000, cycleStatus: 'ended', docStart: '2026-07-01' },
  ];

  const expectedActive = naiveSortPonds(unsortedPonds.filter(p => p.cycleId === 'c1'));
  const expectedPl = naiveSortPonds(unsortedPonds);

  const originalLocaleCompare = String.prototype.localeCompare;
  let localeCompareCalls = 0;
  String.prototype.localeCompare = function (...args) {
    localeCompareCalls++;
    return originalLocaleCompare.apply(this, args);
  };
  try {
    const active = getActiveExpensePonds(unsortedPonds, cycles, '2026-08-15', 'Asia/Jakarta');
    const pl = getPlExpensePonds(unsortedPonds, cycles, '2026-08-15', 'Asia/Jakarta');
    const preview = buildProductionAllocation(600000, 'active_pond_area', unsortedPonds.filter(p => p.cycleId === 'c1'), {}, 0);

    assert.deepEqual(active.map(p => p.id), expectedActive.map(p => p.id));
    assert.deepEqual(pl.map(p => p.id), expectedPl.map(p => p.id));
    assert.deepEqual(preview.allocations.map(a => a.pondId), expectedActive.map(p => p.id));
    assert.equal(localeCompareCalls, 0, `Expected cached Intl.Collator (0 localeCompare calls), got ${localeCompareCalls}`);
  } finally {
    String.prototype.localeCompare = originalLocaleCompare;
  }
});

test('scopeExpenseRecords preserves exact parity across legacy, duplicate-pond, invalid, and mixed records', () => {
  const ponds = [
    { id: 'p1', pondName: 'A1', pondCycleId: 'pc1', cycleId: 'c1' },
    { id: 'p1', pondName: 'A1-dup', pondCycleId: 'pc1', cycleId: 'c2' }, // duplicate id/pondCycleId: first match (c1) must win
    { id: 'p2', pondName: 'A2', pondCycleId: 'pc2', cycleId: 'c2' },
    { id: 'p3', pondName: 'A3', cycleId: 'c1' }, // pondCycleId missing -> falls back to id
  ];

  const records = [
    // Valid legacy split without row.cycleId or record.cycleId (resolves via pondCycleId & pondId)
    {
      id: 'legacy-split',
      amount: 1000.33,
      cycleId: '',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'pc1', amount: 333.44 },
        { pondId: 'p2', pondCycleId: 'pc2', amount: 333.45 },
        { pondId: 'p3', amount: 333.44 },
      ],
    },
    // Modern split with explicit row.cycleId overriding pond lookup
    {
      id: 'modern-split',
      amount: '500',
      cycleId: '',
      pondAllocations: [
        { pondId: 'p1', cycleId: 'c2', amount: 200 },
        { pondId: 'p2', cycleId: 'c1', amount: 300 },
      ],
    },
    // Unallocated record matched via record.pondId -> ponds fallback
    { id: 'unalloc-pond', amount: 250, pondId: 'p3' },
    // Unallocated record matched via record.cycleId directly
    { id: 'unalloc-cycle', amount: 150, cycleId: 'c2' },
    // Invalid allocation sum mismatch with record.cycleId === c1 (falls back to record amount for c1, NaN for c2)
    {
      id: 'invalid-sum-with-cycle',
      amount: 100,
      cycleId: 'c1',
      pondAllocations: [
        { pondId: 'p1', cycleId: 'c1', amount: 80 },
        { pondId: 'p2', cycleId: 'c2', amount: 80 },
      ],
    },
    // Invalid allocation: duplicate pondCycleId
    {
      id: 'invalid-dup-row',
      amount: 100,
      cycleId: '',
      pondAllocations: [
        { pondId: 'p1', pondCycleId: 'pc1', amount: 50 },
        { pondId: 'p1', pondCycleId: 'pc1', amount: 50 },
      ],
    },
    // Invalid allocation: negative amount
    {
      id: 'invalid-neg-row',
      amount: 100,
      cycleId: '',
      pondAllocations: [
        { pondId: 'p1', cycleId: 'c1', amount: -10 },
        { pondId: 'p2', cycleId: 'c2', amount: 110 },
      ],
    },
    // Invalid allocation: missing pondId
    {
      id: 'invalid-missing-pond',
      amount: 100,
      cycleId: '',
      pondAllocations: [{ pondId: '', cycleId: 'c1', amount: 100 }],
    },
    // Invalid bill amount (null / string)
    { id: 'invalid-amount-alloc', amount: 'bad', cycleId: 'c1', pondAllocations: [{ pondId: 'p1', cycleId: 'c1', amount: 10 }] },
    { id: 'invalid-amount-plain', amount: '', cycleId: 'c1' },
    // Unmatched record
    { id: 'other-cycle', amount: 90, cycleId: 'c9' },
  ];

  assert.equal(scopeExpenseRecords(records, 'all', ponds), records);
  for (const scope of ['c1', 'c2', 'c9', 'missing']) {
    const actual = scopeExpenseRecords(records, scope, ponds);
    const expected = naiveScopeExpenseRecords(records, scope, ponds);
    assertScopedEqual(actual, expected, `scope=${scope}`);
  }
});

test('scopeExpenseRecords builds pond lookup index once per call (O(P + R*A)) and skips index for modern records', () => {
  const ponds = Array.from({ length: 150 }, (_, i) => ({
    id: `pond-${i}`,
    pondName: `P${i + 1}`,
    pondCycleId: `pc-${i}`,
    cycleId: `cycle-${i % 10}`,
  }));

  const buildRecords = (includeRowCycleId) => Array.from({ length: 200 }, (_, i) => ({
    id: `exp-${i}`,
    amount: 2000,
    cycleId: '',
    pondAllocations: Array.from({ length: 20 }, (__, j) => {
      const pond = ponds[(i + j) % ponds.length];
      return {
        pondId: pond.id,
        pondCycleId: pond.pondCycleId,
        ...(includeRowCycleId ? { cycleId: pond.cycleId } : {}),
        amount: 100,
      };
    }),
  }));

  const countPondReads = (records) => {
    let pondIndexReads = 0;
    const proxiedPonds = new Proxy(ponds, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) pondIndexReads++;
        return Reflect.get(target, prop, receiver);
      },
    });
    const scoped = scopeExpenseRecords(records, 'cycle-3', proxiedPonds);
    return { scoped, pondIndexReads };
  };

  // Legacy records without row.cycleId: should index ponds at most once (<= 150 reads), not R*A*P (~600k reads)
  const legacyRecords = buildRecords(false);
  const legacy = countPondReads(legacyRecords);
  assert.ok(legacy.scoped.length > 0);
  assert.ok(
    legacy.pondIndexReads <= ponds.length * 2,
    `Expected O(P) pond index build (<= ${ponds.length * 2} reads), got ${legacy.pondIndexReads}`,
  );

  // Modern records with explicit row.cycleId: should not scan ponds at all
  const modernRecords = buildRecords(true);
  const modern = countPondReads(modernRecords);
  assert.equal(modern.scoped.length, legacy.scoped.length);
  assert.equal(modern.pondIndexReads, 0, `Expected 0 pond reads when row.cycleId is present, got ${modern.pondIndexReads}`);
});
