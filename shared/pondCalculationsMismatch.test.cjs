const test = require('node:test');
const assert = require('node:assert/strict');
require('../scripts/register-typescript.cjs');
const tsCalc = require('./pondCalculations.ts');
const orsonCalc = require('../functions/shared/orsonDomain/pondCalculations.js');
const { normalizeFarmDateKey } = require('./farmDate.ts');

const getValidTime = (date) => {
  if (!date) return null;
  const timestamp = new Date(date).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const sortByDateAsc = (samplings) =>
  [...samplings].sort((a, b) => (getValidTime(a.date) ?? 0) - (getValidTime(b.date) ?? 0));

/**
 * Exact reference copy of the original full-scan algorithm used to verify
 * 100% behavioral parity across every edge case.
 */
const referenceDetectFeedBiomassMismatchInsight = (calc, pond, options = {}) => {
  const thresholdPercent = options.thresholdPercent ?? 20;
  const requiredRecords = options.requiredRecords ?? 2;
  const sortedSamplings = sortByDateAsc(pond.samplings || []);
  const qualifyingRecords = sortedSamplings
    .filter((sampling) => !calc.isBaselineSampling(sampling))
    .map((sampling) => {
      const mbw = calc.getSamplingMbw(sampling);
      const feedKg = calc.getSamplingFeedAmount(sampling);
      const feedRatePercent = calc.getFeedRateFromMbw(mbw);
      if (mbw <= 0 || feedKg <= 0 || !feedRatePercent) return null;

      const metricsToDate = calc.calculatePondMetricsWithHarvest({
        ...pond,
        samplings: sortedSamplings.filter((item) => {
          const itemTime = getValidTime(item.date);
          const samplingTime = getValidTime(sampling.date);
          if (itemTime === null || samplingTime === null) return item === sampling;
          return itemTime <= samplingTime;
        }),
        mortalityRecords: (pond.mortalityRecords || []).filter((record) => {
          const recordTime = getValidTime(record.date);
          const samplingTime = getValidTime(sampling.date);
          if (recordTime === null || samplingTime === null) return false;
          return recordTime <= samplingTime;
        }),
      }, undefined, {
        now: getValidTime(sampling.date) === null ? undefined : new Date(getValidTime(sampling.date)),
        currentDateKey: sampling.date ? normalizeFarmDateKey(sampling.date) ?? undefined : undefined,
        skipFrOverride: true,
      });
      const recordBiomassKg = metricsToDate.currentBiomass;
      if (recordBiomassKg <= 0) return null;

      const feedBasedBiomassKg = feedKg / (feedRatePercent / 100);
      const feedBasedPopulation = (feedBasedBiomassKg * 1000) / mbw;
      const differencePercent = (Math.abs(feedBasedBiomassKg - recordBiomassKg) / recordBiomassKg) * 100;

      return {
        sampling,
        date: sampling.date ?? undefined,
        mbw,
        feedKg,
        feedRatePercent,
        recordPopulation: metricsToDate.currentPopulation,
        recordBiomassKg,
        feedBasedPopulation,
        feedBasedBiomassKg,
        differencePercent,
      };
    })
    .filter((record) => record !== null);

  const recentRecords = qualifyingRecords.slice(-requiredRecords);
  if (recentRecords.length < requiredRecords) return null;

  const triggered = recentRecords.every((record) => record.differencePercent >= thresholdPercent);
  if (!triggered) return null;

  const latest = recentRecords[recentRecords.length - 1];
  const averageDifferencePercent = recentRecords.reduce((sum, record) => sum + record.differencePercent, 0) / recentRecords.length;
  const higherCount = recentRecords.filter((record) => record.feedBasedBiomassKg > record.recordBiomassKg).length;
  const lowerCount = recentRecords.filter((record) => record.feedBasedBiomassKg < record.recordBiomassKg).length;
  const direction = higherCount === recentRecords.length
    ? 'feed_based_higher'
    : lowerCount === recentRecords.length
      ? 'feed_based_lower'
      : 'mixed';

  return {
    thresholdPercent,
    requiredRecords,
    triggered,
    records: recentRecords,
    latest,
    averageDifferencePercent,
    direction,
  };
};

const makeDailyPond = ({ days = 120, every = 1, iso = true, feedMultiplier = 1 } = {}) => {
  const dayStr = (index) => new Date(Date.UTC(2026, 0, index + 1, 5)).toISOString().slice(0, iso ? 24 : 10);
  return {
    id: 'pond-1',
    pondName: 'Pond A',
    docStart: dayStr(0),
    initialPopulation: 100000,
    initialWeight: 0.1,
    cycleId: 'cycle-1',
    samplings: Array.from({ length: days }, (_, index) => ({
      id: `s-${index}`,
      date: dayStr(index),
      mbw: index % every === 0 ? 2 + index * 0.2 : 0,
      mortality: 0,
      feedData: {
        totalDailyFeed: String((8 + index * 0.14) * feedMultiplier),
        feedingResponse: 'normal',
        cycleId: 'cycle-1',
      },
    })),
    mortalityRecords: Array.from({ length: days }, (_, index) => ({
      date: dayStr(index),
      count: 5,
      mbwAtRecord: 1 + 0.2 * index,
    })),
  };
};

const countMetricsCalls = (calc, fn) => {
  const original = calc.calculatePondMetricsWithHarvest;
  let calls = 0;
  calc.calculatePondMetricsWithHarvest = (...args) => {
    calls += 1;
    return original(...args);
  };
  try {
    const result = fn();
    return { result, calls };
  } finally {
    calc.calculatePondMetricsWithHarvest = original;
  }
};

const assertParityBoth = (pond, options) => {
  const expectedTs = referenceDetectFeedBiomassMismatchInsight(tsCalc, pond, options);
  const actualTs = tsCalc.detectFeedBiomassMismatchInsight(pond, options);
  const expectedOrson = referenceDetectFeedBiomassMismatchInsight(orsonCalc, pond, options);
  const actualOrson = orsonCalc.detectFeedBiomassMismatchInsight(pond, options);
  assert.deepStrictEqual(actualTs, expectedTs, 'shared TS mismatch insight must match reference');
  assert.deepStrictEqual(actualOrson, expectedOrson, 'Orson JS mirror must match reference');
  assert.deepStrictEqual(actualOrson, actualTs, 'Orson JS mirror must match shared TS');
  return actualTs;
};

test('bounds calculatePondMetricsWithHarvest calls on large daily ponds (shared TS and Orson mirror)', () => {
  const triggeredPond = makeDailyPond({ days: 120, every: 1, iso: true });
  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, triggeredPond);
    const { result, calls } = countMetricsCalls(calc, () => calc.detectFeedBiomassMismatchInsight(triggeredPond));
    assert.deepStrictEqual(result, expected, `${label}: output parity`);
    assert.equal(result?.records.length, 2, `${label}: returns 2 records`);
    assert.equal(calls, 2, `${label}: expected 2 metrics calls for requiredRecords=2, got ${calls}`);
  }

  // Custom requiredRecords = 3 on 120 daily samplings
  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, triggeredPond, { requiredRecords: 3 });
    const { result, calls } = countMetricsCalls(calc, () =>
      calc.detectFeedBiomassMismatchInsight(triggeredPond, { requiredRecords: 3 }),
    );
    assert.deepStrictEqual(result, expected, `${label}: requiredRecords=3 parity`);
    assert.equal(calls, 3, `${label}: expected 3 metrics calls for requiredRecords=3, got ${calls}`);
  }

  // Healthy pond where newest sampling is within threshold stops after 1 metrics call
  const healthyPond = makeDailyPond({ days: 120, every: 1, iso: true });
  const latestSampling = healthyPond.samplings[119];
  const latestMetrics = tsCalc.calculatePondMetricsWithHarvest(healthyPond, undefined, {
    now: new Date(latestSampling.date),
    currentDateKey: normalizeFarmDateKey(latestSampling.date),
    skipFrOverride: true,
  });
  const latestFr = tsCalc.getFeedRateFromMbw(latestSampling.mbw);
  latestSampling.feedData.totalDailyFeed = String(latestMetrics.currentBiomass * (latestFr / 100));

  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, healthyPond);
    const { result, calls } = countMetricsCalls(calc, () => calc.detectFeedBiomassMismatchInsight(healthyPond));
    assert.equal(expected, null);
    assert.equal(result, null);
    assert.equal(calls, 1, `${label}: healthy latest sampling should stop after 1 call, got ${calls}`);
  }
});

test('avoids unnecessary metrics calls for impossible requiredRecords and skipped zero-biomass latest records', () => {
  const pond = makeDailyPond({ days: 40, every: 1, iso: true });

  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    for (const requiredRecords of [41, 100, 1.5, 2.7, Number.POSITIVE_INFINITY]) {
      const { result, calls } = countMetricsCalls(calc, () =>
        calc.detectFeedBiomassMismatchInsight(pond, { requiredRecords }),
      );
      assert.equal(result, null, `${label}: requiredRecords=${requiredRecords} must return null`);
      assert.equal(calls, 0, `${label}: requiredRecords=${requiredRecords} must make 0 calls, got ${calls}`);
    }
  }

  // Pond with only 1 valid MBW sampling among 30 feed-only days makes 0 metrics calls
  const singleMbwPond = makeDailyPond({ days: 30, every: 99, iso: true });
  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, singleMbwPond);
    const { result, calls } = countMetricsCalls(calc, () => calc.detectFeedBiomassMismatchInsight(singleMbwPond));
    assert.equal(expected, null);
    assert.equal(result, null);
    assert.equal(calls, 0, `${label}: single candidate for requiredRecords=2 must make 0 calls, got ${calls}`);
  }

  // Newest sampling triggers, second newest is within threshold -> stops at 2 calls and returns null
  const secondHealthyPond = makeDailyPond({ days: 60, every: 1, iso: true });
  const prevSampling = secondHealthyPond.samplings[58];
  const prevMetrics = tsCalc.calculatePondMetricsWithHarvest({
    ...secondHealthyPond,
    samplings: secondHealthyPond.samplings.slice(0, 59),
    mortalityRecords: secondHealthyPond.mortalityRecords.slice(0, 59),
  }, undefined, {
    now: new Date(prevSampling.date),
    currentDateKey: normalizeFarmDateKey(prevSampling.date),
    skipFrOverride: true,
  });
  prevSampling.feedData.totalDailyFeed = String(
    prevMetrics.currentBiomass * (tsCalc.getFeedRateFromMbw(prevSampling.mbw) / 100),
  );
  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, secondHealthyPond);
    const { result, calls } = countMetricsCalls(calc, () => calc.detectFeedBiomassMismatchInsight(secondHealthyPond));
    assert.equal(expected, null);
    assert.equal(result, null);
    assert.equal(calls, 2, `${label}: failing second-newest record should stop after 2 calls, got ${calls}`);
  }

  // Newest sampling has zero record biomass due to total mortality on final day;
  // it must be skipped and the 2 preceding qualifying samplings returned in chronological order.
  const zeroTailPond = makeDailyPond({ days: 60, every: 1, iso: false });
  zeroTailPond.mortalityRecords.push({
    date: zeroTailPond.samplings[59].date,
    count: 1000000,
    mbwAtRecord: 14,
  });
  for (const [label, calc] of [['shared TS', tsCalc], ['Orson JS', orsonCalc]]) {
    const expected = referenceDetectFeedBiomassMismatchInsight(calc, zeroTailPond);
    const { result, calls } = countMetricsCalls(calc, () => calc.detectFeedBiomassMismatchInsight(zeroTailPond));
    assert.deepStrictEqual(result, expected, `${label}: zero-biomass newest record skipped with exact parity`);
    assert.equal(result?.records[0].sampling.id, 's-57');
    assert.equal(result?.records[1].sampling.id, 's-58');
    assert.equal(calls, 3, `${label}: 1 skipped + 2 qualifying = 3 calls, got ${calls}`);
  }
});

test('preserves exact parity across unusual requiredRecords and thresholdPercent values', () => {
  const pond = makeDailyPond({ days: 6, every: 1, iso: false });
  // Make the oldest record match closely (non-triggering) while newer ones trigger,
  // to specifically exercise requiredRecords = -1 (slice(1)) and 0 / 0.5 / NaN.
  const firstSampling = pond.samplings[0];
  const firstMetrics = tsCalc.calculatePondMetricsWithHarvest({
    ...pond,
    samplings: [firstSampling],
    mortalityRecords: [pond.mortalityRecords[0]],
  }, undefined, {
    now: new Date(`${firstSampling.date}T00:00:00.000Z`),
    currentDateKey: firstSampling.date,
    skipFrOverride: true,
  });
  firstSampling.feedData.totalDailyFeed = String(
    firstMetrics.currentBiomass * (tsCalc.getFeedRateFromMbw(firstSampling.mbw) / 100),
  );

  const requiredValues = [
    -3,
    -1,
    -0,
    0,
    0.5,
    1,
    1.5,
    2,
    2.5,
    5,
    6,
    7,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NaN,
  ];
  for (const requiredRecords of requiredValues) {
    assertParityBoth(pond, { requiredRecords, thresholdPercent: 20 });
  }

  // All records triggering, testing 0, -1, 0.5, NaN when every record passes threshold
  const allTriggered = makeDailyPond({ days: 4, every: 1, iso: false });
  for (const requiredRecords of [-2, -1, 0, 0.5, 1, 2, 4, 5, 1.5, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN]) {
    assertParityBoth(allTriggered, { requiredRecords, thresholdPercent: 10 });
  }

  // Empty pond with requiredRecords = 0, -1, 0.5, -Infinity, NaN
  const emptyPond = { id: 'empty', docStart: '2026-01-01', initialPopulation: 100000, samplings: [] };
  for (const requiredRecords of [-1, 0, 0.5, 1, 2, Number.NEGATIVE_INFINITY, Number.NaN]) {
    assertParityBoth(emptyPond, { requiredRecords, thresholdPercent: 20 });
  }

  // Unusual thresholdPercent values (0, negative, NaN, exact boundary)
  for (const thresholdPercent of [0, -10, 1000, Number.NaN]) {
    assertParityBoth(allTriggered, { requiredRecords: 2, thresholdPercent });
  }
});

test('preserves exact parity for directions (higher, lower, mixed) and boundary threshold', () => {
  const basePond = {
    id: 'dir-pond',
    docStart: '2026-01-01',
    initialPopulation: 100000,
    initialWeight: 0.1,
    samplings: [
      { id: 'd1', date: '2026-01-10', mbw: 5, feed: 200 },
      { id: 'd2', date: '2026-01-20', mbw: 8, feed: 250 },
      { id: 'd3', date: '2026-01-30', mbw: 10, feed: 1 },
    ],
  };

  // Mixed: d2 is feed_based_higher, d3 is feed_based_lower
  const mixed = assertParityBoth(basePond, { requiredRecords: 2, thresholdPercent: 20 });
  assert.equal(mixed?.direction, 'mixed');
  assert.equal(mixed?.latest?.sampling.id, 'd3');

  // All feed_based_higher
  const higherPond = {
    ...basePond,
    samplings: [
      { id: 'h1', date: '2026-01-10', mbw: 5, feed: 200 },
      { id: 'h2', date: '2026-01-20', mbw: 8, feed: 250 },
    ],
  };
  const higher = assertParityBoth(higherPond, { requiredRecords: 2, thresholdPercent: 20 });
  assert.equal(higher?.direction, 'feed_based_higher');

  // All feed_based_lower
  const lowerPond = {
    ...basePond,
    samplings: [
      { id: 'l1', date: '2026-01-10', mbw: 5, feed: 1 },
      { id: 'l2', date: '2026-01-20', mbw: 8, feed: 1 },
    ],
  };
  const lower = assertParityBoth(lowerPond, { requiredRecords: 2, thresholdPercent: 20 });
  assert.equal(lower?.direction, 'feed_based_lower');

  // Exact threshold boundary (differencePercent === thresholdPercent triggers)
  const exactThreshold = lower.records[0].differencePercent;
  assertParityBoth(lowerPond, { requiredRecords: 2, thresholdPercent: exactThreshold });
  assertParityBoth(lowerPond, { requiredRecords: 2, thresholdPercent: exactThreshold + 1e-6 });
});

test('preserves exact parity for duplicate dates, same-day timestamps, out-of-order inputs, invalid dates, missing MBW, and baselines', () => {
  const complexPond = {
    id: 'complex-pond',
    docStart: '2026-01-01',
    baselineDate: '2026-01-05',
    baselineDoc: 5,
    baselineMbw: 2,
    baselineEstimatedPopulation: 90000,
    baselineCumulativeFeed: 50,
    initialPopulation: 100000,
    initialWeight: 0.1,
    samplings: [
      // Out of order, baseline, duplicate dates, same-day ISO timestamps, missing MBW, ABW fallback, invalid dates
      { id: 'dup-b', date: '2026-01-25', mbw: 12, feed: 300 },
      { id: 'same-day-late', date: '2026-01-20T18:30:00+07:00', mbw: 10, feed: 5 },
      { id: 'missing-mbw', date: '2026-01-26', mbw: 0, feedData: { totalDailyFeed: 40 } },
      { id: 'baseline-1', date: '2026-01-05', mbw: 2, feed: 50, isBaselineEstimate: true },
      { id: 'baseline-2', date: '2026-01-27', mbw: 14, feed: 400, source: 'midcycle_onboarding' },
      { id: 'abw-sample', date: '2026-01-15T23:30:00-05:00', abw: 7, feed: 180 },
      { id: 'dup-a', date: '2026-01-25', mbw: 11.5, feed: 2 },
      { id: 'same-day-early', date: '2026-01-20T06:00:00+07:00', mbw: 9.5, feed: 220 },
      { id: 'invalid-date', date: 'not-a-date', mbw: 6, feed: 200 },
      { id: 'no-date', mbw: 6.5, feed: 200 },
      { id: 'zero-feed', date: '2026-01-28', mbw: 15, feed: 0 },
    ],
    mortalityRecords: [
      { date: '2026-01-10', count: 500, mbwAtRecord: 5 },
      { date: '2026-01-20T10:00:00+07:00', count: 1000, mbwAtRecord: 9.5 },
      { date: '2026-01-25', count: 300, observationType: 'none_observed', mbwAtRecord: 12 },
      { date: '2026-01-25', count: 800, observationType: 'estimated_total', mbwAtRecord: 12 },
      { date: 'invalid', count: 5000, mbwAtRecord: 10 },
    ],
  };

  for (const requiredRecords of [1, 2, 3, 4, 8]) {
    assertParityBoth(complexPond, { requiredRecords, thresholdPercent: 20 });
  }

  // Pond with ONLY invalid-date samplings
  const undatedPond = {
    id: 'undated',
    initialPopulation: 50000,
    initialWeight: 0.5,
    samplings: [
      { id: 'u1', date: undefined, mbw: 8, feed: 300 },
      { id: 'u2', date: 'bad-date', mbw: 9, feed: 320 },
    ],
  };
  assertParityBoth(undatedPond, { requiredRecords: 2, thresholdPercent: 20 });
});

test('preserves exact parity with harvest history filters and partial/reconnecting pond snapshots', () => {
  const harvestedPond = {
    id: 'harvest-pond',
    docStart: '2026-01-01',
    initialPopulation: 100000,
    initialWeight: 0.1,
    totalHarvestedPopulation: 35000,
    totalHarvestedBiomass: 350,
    postHarvestBaselineDate: '2026-01-22',
    postHarvestRemainingPopulation: 55000,
    postHarvestRemainingBiomass: 550,
    postHarvestReferenceSamplingId: 's3',
    postHarvestReferenceSamplingDate: '2026-01-22',
    postHarvestReferenceMbw: 10,
    finalHarvestDates: ['2026-02-01'],
    samplings: [
      { id: 's1', date: '2026-01-10', mbw: 5, feed: 5 },
      { id: 's2', date: '2026-01-18', mbw: 8, feed: 250 },
      { id: 's3', date: '2026-01-22', mbw: 10, feed: 2 },
      { id: 's4', date: '2026-01-28', mbw: 12, feed: 350 },
    ],
    mortalityRecords: [
      { date: '2026-01-15', count: 400, mbwAtRecord: 7 },
      { date: '2026-01-25', count: 200, mbwAtRecord: 11 },
    ],
  };

  for (const requiredRecords of [1, 2, 3, 4]) {
    assertParityBoth(harvestedPond, { requiredRecords, thresholdPercent: 20 });
  }

  // Partial / reconnecting pond snapshots
  const partialSnapshots = [
    {},
    { samplings: null, mortalityRecords: null },
    { id: 'partial-1', samplings: [{ date: '2026-01-05' }] },
    { id: 'partial-2', initialStock: 50000, samplings: [{ id: 'a', date: '2026-01-05', mbw: 6, feed: 1 }, { id: 'b', date: '2026-01-12', mbw: 8, feed: 1 }] },
    { id: 'partial-3', initialPopulation: 0, samplings: [{ id: 'a', date: '2026-01-05', mbw: 6, feed: 10 }, { id: 'b', date: '2026-01-12', mbw: 8, feed: 15 }] },
  ];

  for (const snapshot of partialSnapshots) {
    assertParityBoth(snapshot, { requiredRecords: 2, thresholdPercent: 20 });
  }
});
