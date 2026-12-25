const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../scripts/register-typescript.cjs');

const snapshots = require('./reportSnapshots.ts');
const dailyOps = require('./dailyOperationsReport.ts');
const { withFinalHarvestDates } = require('./harvestCalculations.ts');
const { normalizeFarmDateKey } = require('./farmDate.ts');
const { toFiniteNumber } = require('./pondCalculations.ts');

function wrapCountedArray(items) {
  let reads = 0;
  const proxy = new Proxy(items, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads += 1;
      return Reflect.get(target, prop, receiver);
    },
  });
  return { proxy, getReads: () => reads };
}

// Reference implementation mirroring the original unindexed buildPondReportSnapshot semantics.
function referenceBuildPondReportSnapshot(pond, date, harvests, timeZone) {
  const key = normalizeFarmDateKey(date, timeZone);
  if (!key) throw new Error('A valid report date is required.');
  let population = 0;
  let biomass = 0;
  let allPopulation = 0;
  let allBiomass = 0;
  for (const harvest of harvests) {
    if (harvest.voided) continue;
    for (const line of harvest.ponds || []) {
      if (
        line.pondId !== pond.id
        || ((line.cycleId || harvest.cycleId) && pond.cycleId && (line.cycleId || harvest.cycleId) !== pond.cycleId)
      ) continue;
      const harvestDate = normalizeFarmDateKey(harvest.date, timeZone);
      if (!harvestDate) throw new Error('A linked harvest has no valid date. Correct it before exporting historical reports.');
      for (const [weight, size] of [[line.biomass, line.size], [line.subBiomass, line.subSize]]) {
        const kg = toFiniteNumber(weight);
        if (kg <= 0) continue;
        const countPerKg = toFiniteNumber(size);
        if (countPerKg <= 0) throw new Error('A linked harvest is missing shrimp size. Historical population cannot be reconstructed.');
        allBiomass += kg;
        allPopulation += kg * countPerKg;
        if (harvestDate <= key) {
          biomass += kg;
          population += kg * countPerKg;
        }
      }
    }
  }
  if (toFiniteNumber(pond.totalHarvestedPopulation) > allPopulation + 1 || toFiniteNumber(pond.totalHarvestedBiomass) > allBiomass + 0.01) {
    throw new Error('Some harvest history is missing. Reconcile the pond harvest records before exporting a historical report.');
  }
  const throughDate = (record) => {
    const recordKey = normalizeFarmDateKey(record.date, timeZone);
    return Boolean(recordKey && recordKey <= key);
  };
  const laterPostHarvest = (normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone) || '') > key;
  return {
    ...pond,
    finalHarvestDates: withFinalHarvestDates(pond, harvests).finalHarvestDates
      .map((d) => normalizeFarmDateKey(d, timeZone))
      .filter((d) => Boolean(d && d <= key))
      .sort(),
    samplings: (pond.samplings || []).filter(throughDate),
    mortalityRecords: (pond.mortalityRecords || []).filter(throughDate),
    totalHarvestedPopulation: population,
    totalHarvestedBiomass: biomass,
    ...(laterPostHarvest
      ? {
          postHarvestBaselineDate: null,
          postHarvestRemainingBiomass: null,
          postHarvestRemainingPopulation: null,
          postHarvestReferenceSamplingId: null,
          postHarvestReferenceSamplingDate: null,
          postHarvestReferenceMbw: null,
        }
      : {}),
  };
}

test('buildDailyOperationsReport scans harvests once in O(H) and computes sipon once per pond', () => {
  const pondCount = 30;
  const harvestCount = 120;
  const days = 20;
  const mortalityCounters = [];

  const ponds = Array.from({ length: pondCount }, (_, p) => {
    const rawMorts = Array.from({ length: days }, (_, d) => ({
      date: `2026-08-${String(d + 1).padStart(2, '0')}`,
      count: 10,
      siphonedCount: 6,
      mortalCount: 4,
      siponShift: d % 2 === 0 ? 'morning' : 'evening',
      pondCycleId: `pc-${p}`,
    }));
    const countedMorts = wrapCountedArray(rawMorts);
    mortalityCounters.push(countedMorts.getReads);

    const samplings = Array.from({ length: days }, (_, d) => ({
      date: `2026-08-${String(d + 1).padStart(2, '0')}`,
      phMorning: '7.8',
      phEvening: '8.1',
      doMorning: 5.4,
      feedData: { totalDailyFeed: 25 },
      pondCycleId: `pc-${p}`,
    }));

    return {
      id: `p-${p}`,
      pondName: `Pond ${p + 1}`,
      blockName: 'Block A',
      cycleId: 'c1',
      pondCycleId: `pc-${p}`,
      docStart: '2026-07-01',
      pondArea: 2500,
      initialPopulation: 200000,
      totalHarvestedBiomass: 100,
      totalHarvestedPopulation: 5000,
      mortalityRecords: countedMorts.proxy,
      samplings,
    };
  });

  const rawHarvests = Array.from({ length: harvestCount }, (_, h) => {
    const isCurrent = h < pondCount;
    return {
      id: `h-${h}`,
      date: isCurrent ? '2026-08-15' : '2026-06-01',
      cycleId: isCurrent ? 'c1' : 'c0',
      ponds: [{
        pondId: isCurrent ? `p-${h}` : `old-${h}`,
        pondCycleId: isCurrent ? `pc-${h}` : `old-pc-${h}`,
        cycleId: isCurrent ? 'c1' : 'c0',
        harvestType: 'partial',
        biomass: 100,
        size: 50,
      }],
    };
  });
  const countedHarvests = wrapCountedArray(rawHarvests);

  const report = dailyOps.buildDailyOperationsReport({
    companyName: 'Farm A',
    reportDate: '2026-08-20',
    generatedBy: 'Tester',
    ponds,
    harvests: countedHarvests.proxy,
    timeZone: 'Asia/Jakarta',
  });

  assert.equal(report.warnings.length, 0);
  assert.equal(report.siponRows.length, pondCount);
  assert.equal(report.waterQualityRows.length, pondCount);

  // Bounded O(H) harvest scan budget: 1 pass over harvests (120), not P * H * 2 (7,200).
  assert.ok(
    countedHarvests.getReads() <= harvestCount,
    `Expected <= ${harvestCount} harvest reads, got ${countedHarvests.getReads()}`,
  );

  // Bounded 1x sipon scan budget per pond: each pond's mortalityRecords is read once (20), not 5x (100).
  for (let p = 0; p < pondCount; p += 1) {
    const reads = mortalityCounters[p]();
    assert.ok(
      reads <= days,
      `Pond ${p} scanned mortalityRecords ${reads} times (expected <= ${days})`,
    );
  }
});

test('createReportSnapshotHarvestIndex keeps multi-pond multi-date snapshots O(H) and unindexed single call 1x O(H)', () => {
  assert.equal(typeof snapshots.createReportSnapshotHarvestIndex, 'function');

  const pondCount = 20;
  const harvestCount = 150;
  const dates = ['2026-08-05', '2026-08-10', '2026-08-15', '2026-08-20', '2026-08-25'];

  const ponds = Array.from({ length: pondCount }, (_, p) => ({
    id: `p-${p}`,
    pondName: `P${p}`,
    cycleId: 'c1',
    pondCycleId: `pc-${p}`,
    docStart: '2026-07-01',
    initialPopulation: 200000,
    totalHarvestedBiomass: 200,
    totalHarvestedPopulation: 10000,
    samplings: dates.map((date) => ({ date, mbw: 10 })),
    mortalityRecords: dates.map((date) => ({ date, count: 5 })),
  }));

  const rawHarvests = Array.from({ length: harvestCount }, (_, h) => ({
    id: `h-${h}`,
    date: h < pondCount ? '2026-08-12' : '2026-05-01',
    cycleId: h < pondCount ? 'c1' : 'c0',
    ponds: [{
      pondId: h < pondCount ? `p-${h}` : `legacy-${h}`,
      pondCycleId: h < pondCount ? `pc-${h}` : `legacy-pc-${h}`,
      cycleId: h < pondCount ? 'c1' : 'c0',
      harvestType: h % 2 === 0 ? 'final' : 'partial',
      biomass: 200,
      size: 50,
    }],
  }));

  // 1. Indexed snapshots across P * G = 100 calls should only read harvests once (150 reads).
  const indexedHarvests = wrapCountedArray(rawHarvests);
  const harvestIndex = snapshots.createReportSnapshotHarvestIndex(indexedHarvests.proxy, 'Asia/Jakarta');
  for (const pond of ponds) {
    for (const date of dates) {
      const actual = snapshots.buildPondReportSnapshot(pond, date, indexedHarvests.proxy, 'Asia/Jakarta', harvestIndex);
      const expected = referenceBuildPondReportSnapshot(pond, date, rawHarvests, 'Asia/Jakarta');
      assert.deepStrictEqual(actual, expected);
    }
  }
  assert.ok(
    indexedHarvests.getReads() <= harvestCount,
    `Indexed snapshots read harvests ${indexedHarvests.getReads()} times (expected <= ${harvestCount})`,
  );

  // 2. Unindexed single call should read harvests at most once (150 reads, not 300 from withFinalHarvestDates).
  const unindexedHarvests = wrapCountedArray(rawHarvests);
  const unindexedSnap = snapshots.buildPondReportSnapshot(ponds[0], '2026-08-20', unindexedHarvests.proxy, 'Asia/Jakarta');
  assert.deepStrictEqual(unindexedSnap, referenceBuildPondReportSnapshot(ponds[0], '2026-08-20', rawHarvests, 'Asia/Jakarta'));
  assert.ok(
    unindexedHarvests.getReads() <= harvestCount,
    `Unindexed snapshot read harvests ${unindexedHarvests.getReads()} times (expected <= ${harvestCount})`,
  );
});

test('indexed and unindexed buildPondReportSnapshot match reference across all edge cases', () => {
  const harvests = [
    // Multi-pond harvest with sub-grade biomass + legacy missing pondCycleId
    {
      date: '2026-08-05',
      cycleId: 'c1',
      ponds: [
        { pondId: 'p1', harvestType: 'partial', biomass: '100', size: '50', subBiomass: '20', subSize: '80' },
        { pondId: 'p2', pondCycleId: 'pc2', harvestType: 'final', biomass: 300, size: 40 },
      ],
    },
    // Same harvest record with TWO final lines matching p1 (must emit date once)
    {
      date: '2026-08-15T18:00:00Z', // 2026-08-16 in Asia/Jakarta, 2026-08-15 in UTC
      cycleId: 'c1',
      ponds: [
        { pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final', biomass: 400, size: 45 },
        { pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final', biomass: 50, size: 45 },
      ],
    },
    // Separate final harvest on same Jakarta date as above (must emit second date)
    {
      date: '2026-08-16',
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final', biomass: 10, size: 45 }],
    },
    // pondCycleId-only final harvest (different pondId, matching pondCycleId)
    {
      date: '2026-08-12',
      cycleId: 'c1',
      ponds: [{ pondId: 'remapped-id', pondCycleId: 'pc1', harvestType: 'final', biomass: 99, size: 50 }],
    },
    // Mismatched pondCycleId on same pondId (counts toward biomass/pop per existing rule, NOT finalHarvestDates)
    {
      date: '2026-08-11',
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', pondCycleId: 'pc-other', harvestType: 'final', biomass: 15, size: 50 }],
    },
    // Voided harvest with invalid date and missing size (must be ignored completely)
    {
      date: 'not-a-date',
      voided: true,
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', harvestType: 'final', biomass: 500, size: 0 }],
    },
    // Different cycleId (must be ignored for c1 ponds)
    {
      date: '2026-08-03',
      cycleId: 'c2',
      ponds: [{ pondId: 'p1', harvestType: 'final', biomass: 999, size: 50 }],
    },
    // Invalid date on an unrelated pond (must NOT throw for p1/p2, MUST throw for p-bad-date)
    {
      date: '2026-02-30',
      cycleId: 'c1',
      ponds: [{ pondId: 'p-bad-date', harvestType: 'partial', biomass: 50, size: 50 }],
    },
    // Missing size on an unrelated pond (must NOT throw for p1/p2, MUST throw for p-bad-size)
    {
      date: '2026-08-10',
      cycleId: 'c1',
      ponds: [{ pondId: 'p-bad-size', harvestType: 'partial', biomass: 50, size: 0 }],
    },
    // Zero biomass with zero size (must NOT throw)
    {
      date: '2026-08-10',
      cycleId: 'c1',
      ponds: [{ pondId: 'p-zero', harvestType: 'partial', biomass: 0, size: 0 }],
    },
  ];

  const basePonds = [
    {
      id: 'p1',
      pondName: 'Active Pond 1',
      cycleId: 'c1',
      pondCycleId: 'pc1',
      cycleStatus: 'active',
      docStart: '2026-07-01',
      initialPopulation: 200000,
      totalHarvestedBiomass: 595,
      totalHarvestedPopulation: 100 * 50 + 20 * 80 + 400 * 45 + 50 * 45 + 10 * 45 + 15 * 50,
      postHarvestBaselineDate: '2026-08-12',
      postHarvestRemainingBiomass: 800,
      postHarvestRemainingPopulation: 40000,
      postHarvestReferenceSamplingId: 's2',
      postHarvestReferenceSamplingDate: '2026-08-11',
      postHarvestReferenceMbw: 20,
      samplings: [
        { date: '2026-08-04', mbw: 12 },
        { date: '2026-08-12', mbw: 16 },
        { date: '2026-08-15T18:00:00Z', mbw: 18 },
        { date: '', mbw: 99 },
        { date: '2026-08-20', mbw: 22 },
      ],
      mortalityRecords: [
        { date: '2026-08-04', count: 5 },
        { date: '2026-08-16', count: 8 },
        { date: undefined, count: 99 },
      ],
    },
    {
      id: 'p2',
      pondName: 'Ended Pond 2',
      cycleId: 'c1',
      pondCycleId: 'pc2',
      cycleStatus: 'ended',
      cycleEndedAt: '2026-08-06',
      docStart: '2026-07-01',
      initialPopulation: 100000,
      totalHarvestedBiomass: 300,
      totalHarvestedPopulation: 12000,
      samplings: [{ date: '2026-08-05', mbw: 25 }],
      mortalityRecords: [],
    },
    {
      id: 'p-zero',
      pondName: 'Zero Line Pond',
      cycleId: 'c1',
      docStart: '2026-07-01',
      initialPopulation: 50000,
      totalHarvestedBiomass: 0,
      totalHarvestedPopulation: 0,
      samplings: [],
      mortalityRecords: [],
    },
  ];

  for (const timeZone of ['UTC', 'Asia/Jakarta', 'America/Los_Angeles']) {
    const index = snapshots.createReportSnapshotHarvestIndex(harvests, timeZone);
    for (const pond of basePonds) {
      for (const date of ['2026-08-04', '2026-08-05', '2026-08-11', '2026-08-12', '2026-08-15', '2026-08-16', '2026-08-25']) {
        const expected = referenceBuildPondReportSnapshot(pond, date, harvests, timeZone);
        const actualIndexed = snapshots.buildPondReportSnapshot(pond, date, harvests, timeZone, index);
        const actualUnindexed = snapshots.buildPondReportSnapshot(pond, date, harvests, timeZone);
        assert.deepStrictEqual(actualIndexed, expected, `Indexed mismatch for ${pond.id} on ${date} (${timeZone})`);
        assert.deepStrictEqual(actualUnindexed, expected, `Unindexed mismatch for ${pond.id} on ${date} (${timeZone})`);
      }
    }
  }

  // Timezone mismatch safety: index built for UTC still yields exact Asia/Jakarta snapshot.
  const utcIndex = snapshots.createReportSnapshotHarvestIndex(harvests, 'UTC');
  assert.deepStrictEqual(
    snapshots.buildPondReportSnapshot(basePonds[0], '2026-08-15', harvests, 'Asia/Jakarta', utcIndex),
    referenceBuildPondReportSnapshot(basePonds[0], '2026-08-15', harvests, 'Asia/Jakarta'),
  );

  // Error parity for invalid harvest date, missing harvest size, missing harvest history, and invalid report date.
  const jakartaIndex = snapshots.createReportSnapshotHarvestIndex(harvests, 'Asia/Jakarta');
  assert.throws(
    () => snapshots.buildPondReportSnapshot({ id: 'p-bad-date', cycleId: 'c1' }, '2026-08-15', harvests, 'Asia/Jakarta', jakartaIndex),
    /no valid date/,
  );
  assert.throws(
    () => snapshots.buildPondReportSnapshot({ id: 'p-bad-size', cycleId: 'c1' }, '2026-08-15', harvests, 'Asia/Jakarta', jakartaIndex),
    /missing shrimp size/,
  );
  assert.throws(
    () => snapshots.buildPondReportSnapshot({ id: 'p-missing', cycleId: 'c1', totalHarvestedBiomass: 50 }, '2026-08-15', harvests, 'Asia/Jakarta', jakartaIndex),
    /harvest history is missing/,
  );
  assert.throws(
    () => snapshots.buildPondReportSnapshot(basePonds[0], 'not-a-date', harvests, 'Asia/Jakarta', jakartaIndex),
    /valid report date is required/,
  );
});

test('buildDailyOperationsReport preserves sipon, water-quality, warning, and undated-record parity', () => {
  const harvests = [
    {
      date: '2026-08-05',
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'partial', biomass: 100, size: 50 }],
    },
    {
      date: '2026-08-10',
      cycleId: 'c1',
      ponds: [{ pondId: 'p1', pondCycleId: 'pc1', harvestType: 'final', biomass: 200, size: 40 }],
    },
    {
      date: '2026-08-10',
      cycleId: 'c1',
      ponds: [{ pondId: 'p-warn', harvestType: 'partial', biomass: 50, size: 0 }],
    },
  ];

  const ponds = [
    {
      id: 'p1',
      pondName: 'Pond 1',
      blockName: 'Block A',
      cycleId: 'c1',
      pondCycleId: 'pc1',
      docStart: '2026-07-01',
      pondArea: 2500,
      initialPopulation: 100000,
      totalHarvestedBiomass: 300,
      totalHarvestedPopulation: 13000,
      baselineDate: '2026-07-20',
      baselineCumulativeFeed: 150,
      mortalityRecords: [
        { date: '2026-08-04', siphonedCount: 4, mortalCount: 6, siponShift: 'morning', pondCycleId: 'pc1' },
        { date: '2026-08-08', siphonedCount: 3, mortalCount: 2, siponShift: 'morning', pondCycleId: 'pc1' },
        { date: '2026-08-08', siphonedCount: 5, mortalCount: 1, siponShift: 'evening', pondCycleId: 'pc1' },
        { date: '2026-08-08', count: 7, pondCycleId: 'pc1' },
        { date: '2026-08-08', count: 99, pondCycleId: 'old-pc' },
        { date: null, count: 12, pondCycleId: 'pc1' },
        { date: '2026-08-09', count: 20, pondCycleId: 'pc1' },
      ],
      samplings: [
        { date: '2026-07-20', isBaselineEstimate: true, cumulativeFeedToDate: 180, pondCycleId: 'pc1' },
        { date: '2026-08-05', feedData: { totalDailyFeed: '40' }, pondCycleId: 'pc1' },
        {
          date: '2026-08-08',
          doMorning: 5.1,
          doEvening: 6.2,
          ammonia: 0,
          phMorning: '7.6',
          phEvening: '8.2',
          temperatureMorning: '28.0',
          temperatureEvening: '29.5',
          waterAppearanceMorning: 'Green',
          waterAppearanceEvening: 'Dark Green',
          waterDepthCmMorning: '140',
          waterDepthCmEvening: '138',
          transparencyMorning: '35',
          transparencyEvening: '32',
          salinity: '22',
          alkalinity: '140',
          waterQualityRecordedByName: 'Budi',
          feedData: { totalDailyFeed: '55' },
          pondCycleId: 'pc1',
        },
        { date: '2026-08-08', doMorning: 'bad', pondCycleId: 'pc1' },
      ],
    },
    {
      id: 'p-warn',
      pondName: 'Broken Harvest Pond',
      cycleId: 'c1',
      docStart: '2026-07-01',
      initialPopulation: 50000,
      samplings: [{ date: '2026-08-08', phMorning: '7.9' }],
      mortalityRecords: [],
    },
    {
      id: 'p-no-init-pop',
      pondName: 'Zero Init Pop Pond',
      cycleId: 'c1',
      docStart: '2026-07-01',
      initialPopulation: 0,
      samplings: [{ date: '2026-08-08', feedData: { totalDailyFeed: '10' } }],
      mortalityRecords: [],
    },
  ];

  // With harvests: undated mortality record (count: 12) is excluded by snapshot filtering; p-warn generates warning.
  const withHarvests = dailyOps.buildDailyOperationsReport({
    companyName: 'Test Farm',
    reportDate: '2026-08-08',
    generatedBy: 'Admin',
    ponds,
    harvests,
    timeZone: 'UTC',
  });
  assert.deepStrictEqual(withHarvests.warnings, [
    'Broken Harvest Pond: A linked harvest is missing shrimp size. Historical population cannot be reconstructed.',
  ]);
  assert.equal(withHarvests.siponRows.length, 2);
  assert.deepStrictEqual(withHarvests.siponRows[0], {
    pondName: 'Pond 1',
    blockName: 'Block A',
    doc: 38,
    morningSiphoned: 3,
    morningMortal: 2,
    morningTotal: 5,
    eveningSiphoned: 5,
    eveningMortal: 1,
    eveningTotal: 6,
    dailyTotal: 18,
    cumulativeTotal: 28,
    estimatedPopulation: 94972, // 100000 - 28 - 5000 (Aug 5 partial harvest only)
    density: 94972 / 2500,
    hasUnclassifiedData: true,
  });
  assert.equal(withHarvests.waterQualityRows.length, 2);
  assert.equal(withHarvests.waterQualityRows[0].doMorning, 'N/A'); // last non-empty value on day was 'bad'
  assert.equal(withHarvests.waterQualityRows[0].doEvening, '6.2');
  assert.equal(withHarvests.waterQualityRows[0].ammonia, '0');
  assert.equal(withHarvests.waterQualityRows[0].phRange, '0.60');
  assert.equal(withHarvests.waterQualityRows[0].dailyFeedKg, '55');
  assert.equal(withHarvests.waterQualityRows[0].cumulativeFeedKg, '275'); // 180 baseline + 40 + 55
  assert.equal(withHarvests.waterQualityRows[0].estimatedPopulation, 94972);
  assert.equal(withHarvests.waterQualityRows[1].estimatedPopulation, null);

  // Without harvests: undated mortality record (count: 12) is still included in cumulativeTotal (preserves legacy behavior).
  const withoutHarvests = dailyOps.buildDailyOperationsReport({
    companyName: 'Test Farm',
    reportDate: '2026-08-08',
    generatedBy: 'Admin',
    ponds: [ponds[0]],
    timeZone: 'UTC',
  });
  assert.equal(withoutHarvests.siponRows[0].cumulativeTotal, 40); // 10 + 18 + 12
  assert.equal(withoutHarvests.siponRows[0].estimatedPopulation, 86960); // 100000 - 40 - 13000
});

test('web shrimp sampling export pre-builds and reuses the harvest index', () => {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../web/src/app/dashboard/reports/shrimp/page.tsx'),
    'utf8',
  );
  assert.match(source, /createReportSnapshotHarvestIndex/);
  assert.match(source, /buildPondReportSnapshot\([^)]*harvestIndex/);
});
