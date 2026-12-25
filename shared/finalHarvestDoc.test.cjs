const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getPondCurrentDoc } = require('./pondCalculations.ts');
const {
  applyHarvestImpactToPond,
  attachFinalHarvestDatesToPonds,
  createFinalHarvestDateLookup,
  reverseHarvestImpactOnPond,
  withFinalHarvestDates,
} = require('./harvestCalculations.ts');
const { buildWebCycleReport } = require('../web/src/lib/cycleReport.ts');

const pond = { id: 'p1', pondName: 'Pond 1', cycleId: 'c1', pondCycleId: 'pc1', cycleStatus: 'active', docStart: '2026-07-01', cycleStartedAt: '2026-07-01', initialPopulation: 1000, initialWeight: 1, samplings: [] };
const final = { pondId: 'p1', harvestType: 'final', biomass: 10, size: 100, price: 5 };
const partial = { ...final, harvestType: 'partial' };

test('DOC stops at final harvest while the pond stays active and later records are added', () => {
  const harvested = applyHarvestImpactToPond(pond, final, '2026-07-31');
  assert.equal(harvested.cycleStatus, 'active');
  assert.equal(getPondCurrentDoc(harvested, 'UTC', '2026-08-15'), 30);
  assert.equal(getPondCurrentDoc({ ...harvested, cycleEndedAt: '2026-08-20', samplings: [{ date: '2026-08-15', feed: 1 }] }, 'UTC', '2026-09-01'), 30);
  assert.equal(getPondCurrentDoc(harvested, 'UTC', '2026-07-20'), 19, 'historical DOC remains historical');
  assert.equal(getPondCurrentDoc(applyHarvestImpactToPond(pond, partial, '2026-07-31'), 'UTC', '2026-08-15'), 45, 'partial harvest keeps counting');
  assert.equal(getPondCurrentDoc({ ...harvested, baselineDate: '2026-07-11', baselineDoc: 20 }, 'UTC', '2026-08-15'), 40, 'midcycle baseline is preserved');
});

test('editing or voiding final harvest updates DOC and preserves other finals', () => {
  const harvested = applyHarvestImpactToPond(pond, final, '2026-07-31');
  const reversed = reverseHarvestImpactOnPond(harvested, final, '2026-07-31');
  assert.equal(getPondCurrentDoc(reversed, 'UTC', '2026-08-15'), 45);
  assert.equal(getPondCurrentDoc(applyHarvestImpactToPond(reversed, final, '2026-08-02'), 'UTC', '2026-08-15'), 32);
  const twice = applyHarvestImpactToPond(harvested, final, '2026-08-02');
  assert.equal(getPondCurrentDoc(reverseHarvestImpactOnPond(twice, final, '2026-07-31'), 'UTC', '2026-08-15'), 32);
  assert.equal(getPondCurrentDoc(reverseHarvestImpactOnPond(twice, final, '2026-08-02'), 'UTC', '2026-08-15'), 30);
});

test('ponds in the same cycle stop DOC on their own final harvest dates', () => {
  const secondPond = { ...pond, id: 'p2', pondName: 'Pond 2', pondCycleId: 'pc2' };
  const secondFinal = { ...final, pondId: 'p2', pondCycleId: 'pc2' };
  const firstHarvested = applyHarvestImpactToPond(pond, final, '2026-07-31');
  const secondHarvested = applyHarvestImpactToPond(secondPond, secondFinal, '2026-08-02');
  assert.equal(getPondCurrentDoc(firstHarvested, 'UTC', '2026-08-20'), 30);
  assert.equal(getPondCurrentDoc(secondHarvested, 'UTC', '2026-08-20'), 32);

  const correctedFirst = applyHarvestImpactToPond(
    reverseHarvestImpactOnPond(firstHarvested, final, '2026-07-31'), final, '2026-08-01',
  );
  assert.equal(getPondCurrentDoc(correctedFirst, 'UTC', '2026-08-20'), 31);
  assert.equal(getPondCurrentDoc(secondHarvested, 'UTC', '2026-08-20'), 32);

  const report = buildWebCycleReport({
    cycle: { id: 'c1', cycleName: 'Cycle 1', status: 'closed', closedAt: '2026-08-20' },
    ponds: [pond, secondPond],
    harvestRecords: [
      { id: 'h1', date: '2026-08-01', cycleId: 'c1', ponds: [final] },
      { id: 'h2', date: '2026-08-02', cycleId: 'c1', ponds: [secondFinal] },
    ],
    feeds: [], additives: [], expenses: [], assets: [], timeZone: 'UTC', includeComparison: false,
  });
  assert.equal(report.ponds.find((entry) => entry.id === 'p1').doc, 31);
  assert.equal(report.ponds.find((entry) => entry.id === 'p2').doc, 32);
  const { buildCycleReport } = require('../app/services/cycleReportService.ts');
  const { calculatePondMetricsWithHarvest } = require('./pondCalculations.ts');
  const mobileReport = buildCycleReport({
    cycleId: 'c1', cycles: [report.cycle], ponds: [pond, secondPond],
    harvestRecords: report.harvestRecords, feeds: [], additives: [], expenses: [], assets: [],
    calculatePondMetricsWithHarvest, includeComparison: false,
  });
  assert.equal(mobileReport.ponds.find((entry) => entry.id === 'p1').doc, 31);
  assert.equal(mobileReport.ponds.find((entry) => entry.id === 'p2').doc, 32);
});

test('legacy final harvest resolution ignores voided records and other cycles', () => {
  const records = [
    { date: '2026-07-31', cycleId: 'c1', ponds: [final] },
    { date: '2026-08-02', cycleId: 'c1', voided: true, ponds: [final] },
    { date: '2026-08-05', cycleId: 'other', ponds: [final] },
  ];
  assert.deepEqual(withFinalHarvestDates(pond, records).finalHarvestDates, ['2026-07-31']);
});

test('cycle report uses final harvest end date and includes later additive and finance costs', () => {
  const result = buildWebCycleReport({
    cycle: { id: 'c1', cycleName: 'Cycle 1', status: 'closed', closedAt: '2026-08-20' },
    ponds: [{ ...pond, cycleEndedAt: '2026-08-20' }],
    harvestRecords: [{ id: 'h1', date: '2026-07-31', cycleId: 'c1', ponds: [final] }],
    feeds: [], additives: [{ usageHistory: [{ date: '2026-08-05', cycleId: 'c1', pondId: 'p1', quantity: 1, totalCost: 10 }] }],
    expenses: [{ id: 'e1', date: '2026-08-10', cycleId: 'c1', pondId: 'p1', category: 'Labor', amount: 20 }],
    assets: [], timeZone: 'UTC', includeComparison: false,
  });
  assert.equal(result.ponds[0].doc, 30);
  assert.equal(result.ponds[0].endedAt, '2026-07-31');
  assert.equal(result.totals.costs.additives, 10);
  assert.equal(result.totals.costs.manualExpenses, 20);
});

test('mobile cycle report keeps final DOC and includes expenses posted afterward', () => {
  const { buildCycleReport } = require('../app/services/cycleReportService.ts');
  const { calculatePondMetricsWithHarvest } = require('./pondCalculations.ts');
  const result = buildCycleReport({ cycleId: 'c1', cycles: [{ id: 'c1', cycleName: 'Cycle 1', status: 'closed', closedAt: '2026-08-20' }],
    ponds: [{ ...pond, cycleEndedAt: '2026-08-20' }], harvestRecords: [{ id: 'h1', date: '2026-07-31', cycleId: 'c1', ponds: [final] }],
    feeds: [], additives: [], assets: [], expenses: [{ id: 'e1', date: '2026-08-10', cycleId: 'c1', pondId: 'p1', category: 'Labor', amount: 20 }],
    calculatePondMetricsWithHarvest, includeComparison: false,
  });
  assert.equal(result.ponds[0].doc, 30);
  assert.equal(result.ponds[0].endedAt, '2026-07-31');
  assert.equal(result.totals.costs.manualExpenses, 20);
});

test('historical report snapshot caps later DOC at final harvest', () => {
  const { buildPondReportSnapshot, reportCalculationOptions } = require('./reportSnapshots.ts');
  const snapshot = buildPondReportSnapshot(pond, '2026-08-10', [{ id: 'h1', date: '2026-07-31', cycleId: 'c1', ponds: [final] }], 'UTC');
  assert.equal(reportCalculationOptions(snapshot, '2026-08-10', 'UTC').currentDoc, 30);
  assert.equal(reportCalculationOptions(snapshot, '2026-07-20', 'UTC').currentDoc, 19);
});

test('attachFinalHarvestDatesToPonds matches withFinalHarvestDates across cycles, legacy IDs, duplicates, voided and missing fields', () => {
  const ponds = [
    { id: 'p1', cycleId: 'c1', pondCycleId: 'pc1', finalHarvestDates: ['2020-01-01'] },
    { id: 'p1', cycleId: 'c2', pondCycleId: 'pc1-c2' },
    { id: 'p1' },
    { id: 'legacy-p', pondCycleId: 'pc1' },
    { id: 'legacy-p' },
    { id: 'p2', cycleId: 'c1', pondCycleId: 'pc2' },
    { id: 'p3', cycleId: 'c1' },
    { id: 'unmatched', cycleId: 'c9', pondCycleId: 'pc9' },
  ];

  const records = [
    // Out-of-order dates and multi-pond final harvest with duplicate lines for the same pond in one record
    {
      date: '2026-08-15',
      cycleId: 'c1',
      ponds: [
        { pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' },
        { pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' },
        { pondId: 'p2', pondCycleId: 'pc2', harvestType: 'final' },
      ],
    },
    // Separate record on same date (must preserve duplicate date across separate records)
    {
      date: '2026-08-15',
      ponds: [
        { pondId: 'p1', harvestType: 'final' },
      ],
    },
    // Earlier date with line-level cycleId overriding record.cycleId and legacy pondId matching via pondCycleId
    {
      date: '2026-07-20',
      cycleId: 'c2',
      ponds: [
        { pondId: 'legacy-p', pondCycleId: 'pc1', cycleId: 'c1', harvestType: 'final' },
      ],
    },
    // Mixed mismatched + valid pondCycleId lines for same pond in one record
    {
      date: '2026-08-05',
      cycleId: 'c1',
      ponds: [
        { pondId: 'p1', pondCycleId: 'wrong-pc', harvestType: 'final' },
        { pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' },
      ],
    },
    // Different cycleId must not match c1 pond
    {
      date: '2026-08-22',
      cycleId: 'c2',
      ponds: [
        { pondId: 'p1', pondCycleId: 'pc1-c2', harvestType: 'final' },
        { pondId: 'p2', pondCycleId: 'pc2', harvestType: 'final' },
      ],
    },
    // Voided final harvest must be ignored
    {
      date: '2026-08-01',
      cycleId: 'c1',
      voided: true,
      ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' }],
    },
    // Partial harvest must be ignored
    {
      date: '2026-07-10',
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'partial' }],
    },
    // Missing date, missing ponds, null/empty lines
    { cycleId: 'c1', ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' }] },
    { date: '', cycleId: 'c1', ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final' }] },
    { date: '2026-08-18', cycleId: 'c1', ponds: null },
    { date: '2026-08-19', cycleId: 'c1' },
    { date: '2026-08-20', cycleId: 'c1', ponds: [{ pondId: null, pondCycleId: null, harvestType: 'final' }] },
    // Missing cycleId on both record and line (matches any cycleId on pond)
    { date: '2026-07-01', ponds: [{ pondId: 'p3', harvestType: 'final' }] },
  ];

  for (const inputRecords of [records, records.slice(2), []]) {
    const expected = ponds.map((item) => withFinalHarvestDates(item, inputRecords));
    const batchActual = attachFinalHarvestDatesToPonds(ponds, inputRecords);
    assert.deepEqual(batchActual, expected);

    const lookup = createFinalHarvestDateLookup(inputRecords);
    const lookupActual = ponds.map((item) => lookup(item));
    assert.deepEqual(lookupActual, expected);
  }

  assert.deepEqual(attachFinalHarvestDatesToPonds([], records), []);
});

test('attachFinalHarvestDatesToPonds scans harvest lines in bounded O(H * L) regardless of pond count', () => {
  const pondCount = 120;
  const harvestCount = 200;
  const linesPerHarvest = 4;
  const ponds = Array.from({ length: pondCount }, (_, i) => ({
    id: `pond-${i}`,
    pondCycleId: `pc-${i}`,
    cycleId: 'c-active',
  }));

  let lineReads = 0;
  const records = Array.from({ length: harvestCount }, (_, h) => {
    const rawLines = Array.from({ length: linesPerHarvest }, (_, l) => {
      const idx = (h * linesPerHarvest + l) % pondCount;
      return {
        pondId: `pond-${idx}`,
        pondCycleId: `pc-${idx}`,
        cycleId: h % 3 === 0 ? 'c-old' : 'c-active',
        harvestType: h >= harvestCount - 30 ? 'final' : 'partial',
      };
    });
    const trackedLines = new Proxy(rawLines, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) lineReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    return {
      date: `2026-09-${String((h % 28) + 1).padStart(2, '0')}`,
      cycleId: h % 3 === 0 ? 'c-old' : 'c-active',
      voided: false,
      ponds: trackedLines,
    };
  });

  const batchResult = attachFinalHarvestDatesToPonds(ponds, records);
  assert.equal(lineReads, harvestCount * linesPerHarvest);

  // Confirm exact parity against canonical per-pond matcher.
  const expected = ponds.map((item) => withFinalHarvestDates(item, records));
  assert.deepEqual(batchResult, expected);
});
