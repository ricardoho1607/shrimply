'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '../../..');

function createTsLoader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    let resolved = path.resolve(file);
    if (!path.extname(resolved)) {
      resolved += fs.existsSync(resolved + '.ts') ? '.ts' : '.js';
    }
    if (cache.has(resolved)) return cache.get(resolved).exports;
    const mod = { exports: {} };
    cache.set(resolved, mod);
    const source = fs.readFileSync(resolved, 'utf8');
    const js = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText;
    new Function('module', 'exports', 'require', js)(
      mod,
      mod.exports,
      (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(resolved), name)) : require(name)),
    );
    if (overrides[resolved]) {
      mod.exports = overrides[resolved](mod.exports);
    }
    return mod.exports;
  }
  return load;
}

const load = createTsLoader();
const farmDate = load(path.join(root, 'shared/farmDate.ts'));
const pondCalcs = load(path.join(root, 'shared/pondCalculations.ts'));
const harvestCalcs = load(path.join(root, 'shared/harvestCalculations.ts'));
const financeIntegrity = load(path.join(root, 'shared/financeIntegrity.ts'));
const financeAllocation = load(path.join(root, 'shared/financeExpenseAllocation.ts'));
const reportingIntegrity = load(path.join(root, 'shared/reportingIntegrity.ts'));
const enterpriseCycles = load(path.join(root, 'shared/enterpriseCycles.ts'));
const { buildWebCycleReport } = load(path.join(root, 'web/src/lib/cycleReport.ts'));

// Faithful reference implementation of the pre-optimization buildWebCycleReport
// (calling calculatePondMetricsWithHarvest, withFinalHarvestDates, calculatePondHarvest,
// getLatestMbw, getMbwMovement, and separate passes for inventory and water quality).
function referenceBuildWebCycleReport({
  cycle,
  cycles = [],
  ponds,
  harvestRecords,
  feeds,
  additives,
  expenses,
  assets,
  timeZone,
  includeComparison = true,
  pondId,
  pondIds,
}) {
  const {
    calculatePondMetricsWithHarvest,
    getPondCurrentDoc,
    isBaselineSampling,
    toFiniteNumber,
  } = pondCalcs;
  const { withFinalHarvestDates } = harvestCalcs;
  const { monetaryValue } = financeIntegrity;
  const { scopeExpenseRecords, scopeExpenseRecordsForPonds } = financeAllocation;
  const { savedUsageCost, isCycleOperatingExpense, isMaintenanceExpense } = reportingIntegrity;
  const { getPreviousEnterpriseCycleForSameBlocks } = enterpriseCycles;

  const getDateTime = (value) => {
    if (!value) return null;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) ? timestamp : null;
  };

  const getLatestMbw = (pond) => {
    const latest = [...(pond.samplings || [])]
      .filter((sampling) => !isBaselineSampling(sampling) && toFiniteNumber(sampling.mbw || sampling.abw) > 0)
      .sort((first, second) => (getDateTime(second.date) ?? 0) - (getDateTime(first.date) ?? 0))[0];
    return toFiniteNumber(latest?.mbw || latest?.abw || pond.baselineMbw || pond.initialWeight || 0);
  };

  const getMbwMovement = (pond) => {
    const trend = [...(pond.samplings || [])]
      .filter((sampling) => !isBaselineSampling(sampling) && toFiniteNumber(sampling.mbw || sampling.abw) > 0)
      .sort((first, second) => (getDateTime(first.date) ?? 0) - (getDateTime(second.date) ?? 0))
      .slice(-5)
      .map((sampling) => toFiniteNumber(sampling.mbw || sampling.abw));
    return {
      previousMbw: trend.length > 1 ? trend[trend.length - 2] : 0,
      mbwTrend: trend,
    };
  };

  const hasWaterQualityData = (sampling) => [
    sampling.phMorning,
    sampling.phEvening,
    sampling.doMorning,
    sampling.doEvening,
    sampling.transparency,
    sampling.salinity,
    sampling.temperature,
    sampling.ammonia,
    sampling.operationalNotes,
    sampling.weatherEvent,
    sampling.waterExchangePercent,
    sampling.sludgeLoad,
    sampling.surfaceScum,
    sampling.shrimpBehaviour,
  ].some((value) => value !== null && value !== undefined && String(value).trim() !== '');

  const calculatePondHarvest = (records, targetPondId) => {
    let biomass = 0;
    let population = 0;
    let finalBiomass = 0;
    let finalPopulation = 0;
    let weightedHarvestMbw = 0;
    let weightedHarvestBiomass = 0;

    records.forEach((record) => {
      record.ponds.filter((pond) => pond.pondId === targetPondId).forEach((pond) => {
        const mainBiomass = toFiniteNumber(pond.biomass);
        const subBiomass = toFiniteNumber(pond.subBiomass);
        const mainPopulation = mainBiomass * toFiniteNumber(pond.size);
        const subPopulation = subBiomass * toFiniteNumber(pond.subSize);
        biomass += mainBiomass + subBiomass;
        population += mainPopulation + subPopulation;
        if (mainBiomass > 0 && toFiniteNumber(pond.size) > 0) {
          weightedHarvestMbw += mainBiomass * (1000 / toFiniteNumber(pond.size));
          weightedHarvestBiomass += mainBiomass;
        }
        if (subBiomass > 0 && toFiniteNumber(pond.subSize) > 0) {
          weightedHarvestMbw += subBiomass * (1000 / toFiniteNumber(pond.subSize));
          weightedHarvestBiomass += subBiomass;
        }
        if (pond.harvestType === 'final') {
          finalBiomass += mainBiomass + subBiomass;
          finalPopulation += mainPopulation + subPopulation;
        }
      });
    });

    return {
      biomass,
      population,
      hasFinalHarvest: finalBiomass > 0,
      finalHarvestMbw: finalPopulation > 0 ? (finalBiomass * 1000) / finalPopulation : 0,
      averageHarvestMbw: weightedHarvestBiomass > 0 ? weightedHarvestMbw / weightedHarvestBiomass : 0,
    };
  };

  const selectedIds = pondIds !== undefined ? new Set(pondIds) : pondId ? new Set([pondId]) : null;
  const cyclePonds = ponds.filter((pond) => pond.cycleId === cycle.id && (!selectedIds || selectedIds.has(pond.id)));
  const cyclePondIds = new Set(cyclePonds.map((pond) => pond.id));
  const matchedHarvestRecords = harvestRecords
    .filter((record) => !record.voided)
    .map((record) => ({
      ...record,
      ponds: (record.ponds || []).filter((line) => (
        (!selectedIds || selectedIds.has(line.pondId))
        && (line.cycleId ? line.cycleId === cycle.id : record.cycleId ? record.cycleId === cycle.id : cyclePondIds.has(line.pondId))
      )),
    }))
    .filter((record) => record.ponds.length > 0);
  const matchesUsage = (usage) => (
    usage.source !== 'treatmentMixProduction'
    && (!selectedIds || Boolean(usage.pondId && selectedIds.has(usage.pondId)))
    && (usage.cycleId ? usage.cycleId === cycle.id : Boolean(usage.pondId && cyclePondIds.has(usage.pondId)))
  );

  const feedCost = feeds.flatMap((item) => item.usageHistory || [])
    .filter(matchesUsage)
    .reduce((sum, usage) => sum + savedUsageCost(usage), 0);
  const additiveCost = additives.flatMap((item) => item.usageHistory || [])
    .filter(matchesUsage)
    .reduce((sum, usage) => sum + savedUsageCost(usage), 0);
  const operatingExpenses = (selectedIds
    ? scopeExpenseRecordsForPonds(expenses, cycle.id, cyclePonds, ponds)
    : scopeExpenseRecords(expenses, cycle.id, ponds)
  ).filter(isCycleOperatingExpense);
  const maintenanceCost = operatingExpenses
    .filter(isMaintenanceExpense)
    .reduce((sum, expense) => sum + (monetaryValue(expense.amount) ?? Number.NaN), 0);
  const manualExpenses = operatingExpenses
    .filter((expense) => !isMaintenanceExpense(expense))
    .reduce((sum, expense) => sum + (monetaryValue(expense.amount) ?? Number.NaN), 0);

  let harvestRevenue = 0;
  matchedHarvestRecords.forEach((record) => {
    record.ponds
      .filter((pond) => pond.cycleId === cycle.id || cyclePondIds.has(pond.pondId))
      .forEach((pond) => {
        harvestRevenue += (toFiniteNumber(pond.biomass) * toFiniteNumber(pond.price))
          + (toFiniteNumber(pond.subBiomass) * toFiniteNumber(pond.subPrice));
      });
  });

  const reportPonds = cyclePonds.map((pond) => {
    const metrics = calculatePondMetricsWithHarvest(pond, timeZone);
    const harvest = calculatePondHarvest(matchedHarvestRecords, pond.id);
    const harvestedBiomass = harvest.biomass || toFiniteNumber(pond.totalHarvestedBiomass);
    const harvestedPopulation = harvest.population || toFiniteNumber(pond.totalHarvestedPopulation);
    const initialPopulation = toFiniteNumber(pond.initialPopulation || pond.initialStock);
    const initialWeight = toFiniteNumber(pond.initialWeight || 0.5);
    const initialBiomass = (initialPopulation * initialWeight) / 1000;
    const biomassGain = harvestedBiomass - initialBiomass;
    const mbwMovement = getMbwMovement(pond);

    return {
      id: pond.id,
      pondName: pond.pondName,
      supplier: pond.plSupplier || pond.supplier || 'N/A',
      status: pond.cycleStatus === 'ended' ? 'ended' : 'active',
      stockingDate: pond.cycleStartedAt || pond.docStart || undefined,
      endedAt: withFinalHarvestDates(pond, matchedHarvestRecords).finalHarvestDates.at(-1) || pond.cycleEndedAt,
      doc: getPondCurrentDoc(withFinalHarvestDates(pond, matchedHarvestRecords), timeZone),
      area: toFiniteNumber(pond.pondArea || pond.area),
      initialPopulation,
      initialWeight,
      latestMbw: getLatestMbw(pond),
      previousMbw: mbwMovement.previousMbw,
      mbwTrend: mbwMovement.mbwTrend,
      totalFeedUsed: metrics.totalFeedConsumed,
      harvestedBiomass,
      harvestedPopulation,
      finalHarvestMbw: harvest.finalHarvestMbw,
      averageHarvestMbw: harvest.averageHarvestMbw,
      productivityKgPerHa: toFiniteNumber(pond.pondArea || pond.area) > 0
        ? harvestedBiomass / (toFiniteNumber(pond.pondArea || pond.area) / 10_000)
        : 0,
      actualSurvivalRate: initialPopulation > 0 ? (harvestedPopulation / initialPopulation) * 100 : 0,
      actualFcr: biomassGain > 0 ? metrics.totalFeedConsumed / biomassGain : 0,
      hasFinalHarvest: harvest.hasFinalHarvest,
      closureReason: pond.cycleEndReason,
      isNonHarvestClosure: ['disease', 'reset', 'other'].includes(pond.cycleEndReason || ''),
    };
  });

  const harvestedBiomass = reportPonds.reduce((sum, pond) => sum + pond.harvestedBiomass, 0);
  const harvestedPopulation = reportPonds.reduce((sum, pond) => sum + pond.harvestedPopulation, 0);
  const initialPopulation = reportPonds.reduce((sum, pond) => sum + pond.initialPopulation, 0);
  const totalArea = reportPonds.reduce((sum, pond) => sum + pond.area, 0);
  const fcrPonds = reportPonds.filter((pond) => pond.hasFinalHarvest && pond.actualFcr > 0);
  const fcrBiomassGain = fcrPonds.reduce((sum, pond) => (
    sum + pond.harvestedBiomass - ((pond.initialPopulation * pond.initialWeight) / 1000)
  ), 0);
  const sampledPondCount = cyclePonds.filter((pond) => (pond.samplings || []).some((sampling) => (
    !isBaselineSampling(sampling) && toFiniteNumber(sampling.mbw || sampling.abw) > 0
  ))).length;
  const waterQualityPondCount = cyclePonds.filter((pond) => (pond.samplings || []).some(hasWaterQualityData)).length;
  const waterQualityRecordCount = cyclePonds.reduce((sum, pond) => (
    sum + (pond.samplings || []).filter(hasWaterQualityData).length
  ), 0);
  const averageHarvestMbw = harvestedBiomass > 0
    ? reportPonds.reduce((sum, pond) => sum + (pond.averageHarvestMbw * pond.harvestedBiomass), 0) / harvestedBiomass
    : 0;
  const costs = {
    feed: feedCost,
    additives: additiveCost,
    maintenance: maintenanceCost,
    manualExpenses,
    total: feedCost + additiveCost + maintenanceCost + manualExpenses,
  };
  const grossProfit = harvestRevenue - costs.total;
  const notes = [];
  if (cyclePonds.length === 0) notes.push({ severity: 'warning', key: 'noPonds', message: 'No pond documents were found for this cycle.' });
  if (matchedHarvestRecords.length === 0) notes.push({ severity: 'warning', key: 'noHarvestRecords', message: 'No harvest records are linked to this cycle yet.' });
  if (feeds.flatMap((item) => item.usageHistory || []).filter(matchesUsage).some((usage) => !Number.isFinite(savedUsageCost(usage)))) notes.push({ severity: 'warning', key: 'missingFeedCost', message: 'Some feed usage records do not have a saved cost.' });
  if (additives.flatMap((item) => item.usageHistory || []).filter(matchesUsage).some((usage) => !Number.isFinite(savedUsageCost(usage)))) notes.push({ severity: 'warning', key: 'missingAdditiveCost', message: 'Some additive usage records do not have a saved cost.' });
  cyclePonds.filter((pond) => !(pond.samplings || []).some((sampling) => !isBaselineSampling(sampling) && toFiniteNumber(sampling.mbw || sampling.abw) > 0)).forEach((pond) => {
    notes.push({ severity: 'info', key: 'noMbwSampling', pondName: pond.pondName, message: `${pond.pondName} has no MBW sampling records.` });
  });
  if (assets.some((asset) => (asset.maintenanceHistory || []).length > 0)) notes.push({ severity: 'info', key: 'maintenancePosting', message: 'Maintenance is counted from Finance entries only. Check that each asset maintenance cost has been posted once in Finance; asset-register amounts are not added again.' });
  if (cycle.status !== 'closed') notes.push({ severity: 'info', key: 'cycleNotClosed', message: 'This cycle is not closed yet. Final profitability may still change.' });

  const result = {
    cycle: selectedIds ? {
      ...cycle,
      stockingStartDate: cyclePonds.map((pond) => pond.cycleStartedAt || pond.docStart).filter(Boolean).sort()[0] || cycle.stockingStartDate,
      stockingEndDate: undefined,
      closedAt: cyclePonds.length && cyclePonds.every((pond) => pond.cycleStatus === 'ended')
        ? reportPonds.map((pond) => pond.endedAt).filter(Boolean).sort().at(-1)
        : undefined,
    } : cycle,
    harvestRecords: matchedHarvestRecords,
    ponds: reportPonds,
    notes,
    totals: {
      pondCount: reportPonds.length,
      totalArea,
      initialPopulation,
      harvestedPopulation,
      harvestedBiomass,
      harvestRevenue,
      averageHarvestMbw,
      costs,
      grossProfit,
      costPerKg: harvestedBiomass > 0 ? costs.total / harvestedBiomass : 0,
      revenuePerKg: harvestedBiomass > 0 ? harvestRevenue / harvestedBiomass : 0,
      profitPerKg: harvestedBiomass > 0 ? grossProfit / harvestedBiomass : 0,
      yieldTonPerHa: totalArea > 0 ? (harvestedBiomass * 10) / totalArea : 0,
      overallActualSurvivalRate: initialPopulation > 0 ? (harvestedPopulation / initialPopulation) * 100 : 0,
      actualFcr: fcrBiomassGain > 0 ? fcrPonds.reduce((sum, pond) => sum + pond.totalFeedUsed, 0) / fcrBiomassGain : 0,
      sampledPondCount,
      samplingCoverage: reportPonds.length > 0 ? (sampledPondCount / reportPonds.length) * 100 : 0,
      waterQualityPondCount,
      waterQualityRecordCount,
    },
  };

  if (includeComparison && !selectedIds) {
    const previousCycle = getPreviousEnterpriseCycleForSameBlocks(cycle, cycles, ponds);
    const previousReport = previousCycle ? referenceBuildWebCycleReport({
      cycle: previousCycle,
      cycles,
      ponds,
      harvestRecords,
      feeds,
      additives,
      expenses,
      assets,
      timeZone,
      includeComparison: false,
    }) : null;
    if (previousReport) {
      result.comparison = {
        cycleName: previousReport.cycle.cycleName,
        yieldTonPerHa: previousReport.totals.yieldTonPerHa,
        overallActualSurvivalRate: previousReport.totals.overallActualSurvivalRate,
        actualFcr: previousReport.totals.actualFcr,
        averageHarvestMbw: previousReport.totals.averageHarvestMbw,
        grossMargin: previousReport.totals.harvestRevenue > 0
          ? (previousReport.totals.grossProfit / previousReport.totals.harvestRevenue) * 100
          : 0,
      };
    }
  }

  return result;
}

function assertParity(input, label) {
  const actual = buildWebCycleReport(input);
  const expected = referenceBuildWebCycleReport(input);
  assert.deepStrictEqual(actual, expected, `Mismatch for scenario: ${label}`);
  return actual;
}

test('parity on active cycle with recent FR-qualifying feed records and previous closed cycle comparison', () => {
  const timeZone = 'Asia/Jakarta';
  const todayKey = farmDate.getFarmDateKey(new Date(), timeZone);
  const activeStart = farmDate.shiftDateKey(todayKey, -35);
  const prevEnd = farmDate.shiftDateKey(activeStart, -10);
  const prevStart = farmDate.shiftDateKey(prevEnd, -40);

  const cycles = [
    { id: 'c-prev', cycleName: 'Prev Closed', status: 'closed', blockIds: ['b1', 'b2'], stockingStartDate: prevStart, closedAt: prevEnd },
    { id: 'c-act', cycleName: 'Active Current', status: 'active', blockIds: ['b1', 'b2'], stockingStartDate: activeStart },
  ];

  const ponds = [];
  const harvestRecords = [];
  const feeds = [{ usageHistory: [] }, { usageHistory: [] }];
  const additives = [{ usageHistory: [] }];
  const expenses = [];

  for (const cycle of cycles) {
    const start = cycle.stockingStartDate;
    for (let p = 0; p < 6; p += 1) {
      const pondId = `${cycle.id}-p${p}`;
      const samplings = [];
      const mortalityRecords = [];
      for (let d = 1; d <= 35; d += 1) {
        const date = farmDate.shiftDateKey(start, d);
        const mbw = d % 7 === 0 ? Number((0.5 + d * 0.25).toFixed(2)) : null;
        const latestMbw = 0.5 + Math.floor(d / 7) * 7 * 0.25;
        const fr = pondCalcs.getFeedRateFromMbw(Math.max(1.7, latestMbw)) || 3.5;
        const approxBio = (150_000 * Math.pow(0.998, d) * Math.max(1.7, latestMbw)) / 1000;
        const dailyFeed = Number((approxBio * (fr / 100)).toFixed(1));
        samplings.push({
          id: `s-${pondId}-${d}`,
          date,
          mbw,
          mortality: 0,
          phMorning: d % 2 === 0 ? 7.9 : null,
          doEvening: d % 3 === 0 ? 5.8 : null,
          feedData: { totalDailyFeed: dailyFeed, feedingResponse: 'normal', cycleId: cycle.id, pondCycleId: pondId },
          cycleId: cycle.id,
          pondCycleId: pondId,
        });
        mortalityRecords.push({
          id: `m-${pondId}-${d}`,
          date,
          observationType: 'estimated_total',
          count: 10,
          mbwAtRecord: Math.max(0.5, latestMbw),
          cycleId: cycle.id,
          pondCycleId: pondId,
        });
        feeds[d % 2].usageHistory.push({
          pondId,
          cycleId: cycle.id,
          quantity: dailyFeed,
          totalCost: dailyFeed * 17_500,
          unitPrice: 17_500,
        });
      }
      additives[0].usageHistory.push({
        pondId,
        cycleId: cycle.id,
        quantity: 5,
        totalCost: 120_000,
      });
      ponds.push({
        id: pondId,
        pondName: `Pond ${p + 1}`,
        blockId: p % 2 === 0 ? 'b1' : 'b2',
        pondArea: 2500,
        initialPopulation: 150_000,
        initialWeight: 0.5,
        docStart: start,
        cycleId: cycle.id,
        pondCycleId: pondId,
        cycleStatus: cycle.status === 'closed' ? 'ended' : (p === 0 ? 'ended' : 'active'),
        cycleStartedAt: start,
        cycleEndedAt: cycle.closedAt || (p === 0 ? farmDate.shiftDateKey(start, 30) : undefined),
        cycleEndReason: p === 5 ? 'disease' : (cycle.status === 'closed' ? 'harvested' : undefined),
        samplings,
        mortalityRecords,
      });
      if (cycle.status === 'closed' || p === 0) {
        harvestRecords.push({
          id: `h-${pondId}-part`,
          date: farmDate.shiftDateKey(start, 25),
          cycleId: cycle.id,
          ponds: [{
            pondId,
            cycleId: cycle.id,
            pondCycleId: pondId,
            harvestType: 'partial',
            biomass: 450,
            size: 75,
            price: 60_000,
            subBiomass: 50,
            subSize: 95,
            subPrice: 45_000,
          }],
        });
        harvestRecords.push({
          id: `h-${pondId}-fin`,
          date: farmDate.shiftDateKey(start, 35),
          cycleId: cycle.id,
          ponds: [{
            pondId,
            cycleId: cycle.id,
            pondCycleId: pondId,
            harvestType: 'final',
            biomass: 1800,
            size: 50,
            price: 76_000,
          }],
        });
      }
    }
    expenses.push(
      { cycleId: cycle.id, category: 'Equipment Maintenance', amount: 1_200_000 },
      { cycleId: cycle.id, category: 'Electricity', amount: 3_400_000 },
    );
  }

  const report = assertParity({
    cycle: cycles[1],
    cycles,
    ponds,
    harvestRecords,
    feeds,
    additives,
    expenses,
    assets: [{ maintenanceHistory: [{ cycleId: 'c-act', cost: 1_200_000 }] }],
    timeZone,
    includeComparison: true,
  }, 'active cycle with comparison');

  assert.ok(report.comparison);
  assert.equal(report.comparison.cycleName, 'Prev Closed');
  assert.equal(report.ponds.length, 6);
});

test('parity on baseline samplings, baselineDate cutoffs, legacy feed, future dates, and negative values', () => {
  const timeZone = 'Asia/Jakarta';
  const todayKey = farmDate.getFarmDateKey(new Date(), timeZone);
  const futureDate = farmDate.shiftDateKey(todayKey, 5);
  const pastDay1 = farmDate.shiftDateKey(todayKey, -20);
  const pastDay2 = farmDate.shiftDateKey(todayKey, -15);
  const pastDay3 = farmDate.shiftDateKey(todayKey, -10);
  const pastDay4 = farmDate.shiftDateKey(todayKey, -5);

  const cycle = { id: 'c-base', cycleName: 'Baseline Edge Cases', status: 'active', stockingStartDate: pastDay1 };

  const ponds = [
    // Pond 1: pond-level baselineCumulativeFeed + baselineDate cutoff + ISO timestamp boundary
    {
      id: 'p-base-pond',
      pondName: 'Pond Level Base',
      cycleId: 'c-base',
      docStart: pastDay1,
      initialPopulation: 100_000,
      initialWeight: 0.5,
      pondArea: 2000,
      baselineCumulativeFeed: 500,
      baselineDate: pastDay2,
      baselineMbw: 4.5,
      samplings: [
        // Before/on baselineDate (excluded from operational feed)
        { id: 's1', date: pastDay1, mbw: 3.1, feedData: { totalDailyFeed: 80 } },
        { id: 's2', date: `${pastDay2}T18:00:00Z`, mbw: 4.2, feedData: { totalDailyFeed: 90 } },
        // After baselineDate (included)
        { id: 's3', date: pastDay3, mbw: 6.5, feedData: { totalDailyFeed: 110 } },
        // Future date (excluded from feed, included in MBW/WQ per original behavior)
        { id: 's4', date: futureDate, mbw: 9.0, phMorning: 8.0, feedData: { totalDailyFeed: 999 } },
        // Undated non-baseline (excluded from feed, included in MBW/WQ)
        { id: 's5', date: '', mbw: 5.5, doMorning: 5.2, feedData: { totalDailyFeed: 777 } },
      ],
    },
    // Pond 2: negative baselineCumulativeFeed + baseline sampling appearing AFTER operational samplings
    {
      id: 'p-base-sampling',
      pondName: 'Sampling Level Base',
      cycleId: 'c-base',
      docStart: pastDay1,
      initialPopulation: 100_000,
      initialWeight: 0.5,
      pondArea: 2000,
      baselineCumulativeFeed: -50,
      baselineDate: pastDay2,
      samplings: [
        { id: 'o1', date: pastDay1, feedData: { totalDailyFeed: 40 } },
        { id: 'o2', date: pastDay3, feedData: { totalDailyFeed: 65 } },
        { id: 'o3', date: pastDay4, feedData: { totalDailyFeed: -25 } },
        // Baseline sampling placed at end (unsorted)
        { id: 'b1', date: pastDay2, isBaselineEstimate: true, cumulativeFeedToDate: 320, mbw: 4.0 },
        // Future baseline sampling (must be ignored by feed)
        { id: 'b2', date: futureDate, source: 'midcycle_onboarding', cumulativeFeedToDate: 9000 },
        // Undated baseline sampling (must be considered)
        { id: 'b3', date: '', source: 'midcycle_onboarding', feed: 150 },
      ],
    },
    // Pond 3: legacy feed only (no feedData), including negative feed on an MBW sampling and no baselineDate
    {
      id: 'p-legacy-feed',
      pondName: 'Legacy Feed Pond',
      cycleId: 'c-base',
      docStart: pastDay1,
      initialPopulation: 80_000,
      initialWeight: 0.4,
      pondArea: 1500,
      samplings: [
        { id: 'l1', date: pastDay1, mbw: 3.0, feed: 30 },
        { id: 'l2', date: pastDay2, mbw: 4.0, feed: -5 },
        { id: 'l3', date: pastDay3, mortality: 10, feed: 0 },
        { id: 'l4', date: pastDay4, abw: 6.2, feed: 45, ammonia: 0, surfaceScum: false },
        { id: 'l5', date: futureDate, feed: 500 },
      ],
    },
    // Pond 4: negative baselineCumulativeFeed and NO baseline samplings (must clamp to 0, not -50)
    {
      id: 'p-neg-base',
      pondName: 'Negative Base Only',
      cycleId: 'c-base',
      docStart: pastDay1,
      initialStock: 50_000,
      area: 1000,
      baselineCumulativeFeed: -50,
      baselineMbw: 2.5,
      samplings: [
        { id: 'n1', date: pastDay3, feed: 12 },
      ],
    },
    // Pond 5: feedData empty object (hasFeedData true, totalDailyFeed undefined, legacy feed present)
    {
      id: 'p-empty-feeddata',
      pondName: 'Empty FeedData',
      cycleId: 'c-base',
      docStart: pastDay1,
      initialPopulation: 50_000,
      pondArea: 1000,
      samplings: [
        { id: 'e1', date: pastDay2, feed: 99 },
        { id: 'e2', date: pastDay3, feed: 88, feedData: {} },
      ],
    },
  ];

  assertParity({
    cycle,
    cycles: [cycle],
    ponds,
    harvestRecords: [],
    feeds: [],
    additives: [],
    expenses: [],
    assets: [],
    timeZone,
    includeComparison: false,
  }, 'baseline samplings, cutoffs, legacy feed, future dates');
});

test('parity on duplicate dates, unsorted samplings, invalid calendar dates, and feed tie-breaking', () => {
  const timeZone = 'UTC';
  const cycle = { id: 'c-dup', cycleName: 'Duplicate Dates', status: 'closed', closedAt: '2024-05-01' };

  const ponds = [
    {
      id: 'p-dup',
      pondName: 'Duplicate Pond',
      cycleId: 'c-dup',
      docStart: '2024-02-01',
      initialPopulation: 100_000,
      initialWeight: 0.5,
      pondArea: 2000,
      samplings: [
        // Out-of-order dates + leap day + invalid calendar dates
        { id: 'f-a', date: '2024-03-10', mbw: 10, feedData: { totalDailyFeed: 40 } },
        { id: 'f-z', date: '2024-03-10', mbw: 12, feedData: { totalDailyFeed: 55 } },
        { id: 'f-m', date: '2024-03-10', mbw: 11, feedData: { totalDailyFeed: 48 } },
        { id: 'd-earlier', date: '2024-02-29', mbw: 5.5, feedData: { totalDailyFeed: 20 } },
        { id: 'd-ts1', date: '2024-03-15T06:00:00Z', mbw: 13.1, feedData: { totalDailyFeed: 60 } },
        { id: 'd-ts2', date: '2024-03-15T18:00:00Z', mbw: 13.8, feedData: { totalDailyFeed: 72 } },
        // Two records with identical latest date: latestMbw must pick the FIRST tied element (18.2),
        // matching descending stable sort[0], while mbwTrend preserves order [..., 18.2, 19.4]
        { id: 't1', date: '2024-04-01', mbw: 18.2, feedData: { totalDailyFeed: 80 } },
        { id: 't2', date: '2024-04-01', mbw: 19.4, feedData: { totalDailyFeed: 85 } },
        // Invalid calendar date (excluded from feed by normalizeFarmDateKey, still parsed by Date in MBW)
        { id: 'inv1', date: '2023-02-29', mbw: 2.0, feedData: { totalDailyFeed: 999 } },
        // Whitespace-padded valid date
        { id: 'pad1', date: ' 2024-03-05 ', mbw: 7.5, feedData: { totalDailyFeed: 33 } },
      ],
    },
  ];

  const report = assertParity({
    cycle,
    cycles: [cycle],
    ponds,
    harvestRecords: [],
    feeds: [],
    additives: [],
    expenses: [],
    assets: [],
    timeZone,
    includeComparison: false,
  }, 'duplicate dates and tie-breaking');

  assert.equal(report.ponds[0].latestMbw, 18.2);
  assert.equal(report.ponds[0].previousMbw, 18.2);
  assert.equal(report.ponds[0].mbwTrend.at(-1), 19.4);
});

test('parity on harvests (pondCycleId match/mismatch, multi-final in one record, voided, fallback totals, orphan line)', () => {
  const cycle = { id: 'c-harv', cycleName: 'Harvest Edge Cases', status: 'closed', closedAt: '2025-10-01' };

  const ponds = [
    {
      id: 'p1',
      pondName: 'P1',
      cycleId: 'c-harv',
      pondCycleId: 'pc-1',
      docStart: '2025-06-01',
      cycleStatus: 'ended',
      cycleEndedAt: '2025-09-20',
      initialPopulation: 100_000,
      initialWeight: 0.5,
      pondArea: 2000,
      samplings: [{ id: 's1', date: '2025-07-01', mbw: 8, feed: 100 }],
    },
    {
      id: 'p2',
      pondName: 'P2',
      cycleId: 'c-harv',
      pondCycleId: 'pc-2',
      docStart: '2025-06-01',
      cycleStatus: 'ended',
      cycleEndedAt: '2025-09-10',
      initialPopulation: 100_000,
      initialWeight: 0.5,
      pondArea: 2000,
      totalHarvestedBiomass: 750,
      totalHarvestedPopulation: 40_000,
      samplings: [],
    },
  ];

  const harvestRecords = [
    // Voided record must be ignored completely
    {
      id: 'h-void',
      voided: true,
      date: '2025-09-30',
      cycleId: 'c-harv',
      ponds: [{ pondId: 'p1', cycleId: 'c-harv', pondCycleId: 'pc-1', harvestType: 'final', biomass: 9999, size: 40, price: 99_000 }],
    },
    // Multiple final lines for the SAME pond in ONE record + sub-grade
    {
      id: 'h-multi',
      date: '2025-09-15',
      cycleId: 'c-harv',
      ponds: [
        { pondId: 'p1', cycleId: 'c-harv', pondCycleId: 'pc-1', harvestType: 'final', biomass: 600, size: 50, price: 70_000, subBiomass: 100, subSize: 80, subPrice: 40_000 },
        { pondId: 'p1', cycleId: 'c-harv', pondCycleId: 'pc-1', harvestType: 'final', biomass: 400, size: 55, price: 68_000 },
      ],
    },
    // Mismatched pondCycleId on a later final harvest for p1: calculatePondHarvest counts pondId,
    // while withFinalHarvestDates excludes mismatched pondCycleId!
    {
      id: 'h-mismatch-pc',
      date: '2025-09-28',
      cycleId: 'c-harv',
      ponds: [
        { pondId: 'p1', cycleId: 'c-harv', pondCycleId: 'pc-other', harvestType: 'final', biomass: 200, size: 60, price: 65_000 },
      ],
    },
    // Matched by pondCycleId on a different pondId for p2 (affects withFinalHarvestDates for p2!)
    {
      id: 'h-by-pc',
      date: '2025-09-25',
      cycleId: 'c-harv',
      ponds: [
        { pondId: 'p2-legacy-id', pondCycleId: 'pc-2', harvestType: 'final', biomass: 300, size: 50, price: 72_000 },
      ],
    },
    // Record matched via cycleId with orphan pondId and no line.cycleId (in matchedHarvestRecords, excluded from harvestRevenue)
    {
      id: 'h-orphan',
      date: '2025-09-12',
      cycleId: 'c-harv',
      ponds: [
        { pondId: 'unknown-pond', harvestType: 'partial', biomass: 500, size: 60, price: 50_000 },
      ],
    },
    // Other cycle record (excluded)
    {
      id: 'h-other-cycle',
      date: '2025-09-18',
      cycleId: 'c-other',
      ponds: [
        { pondId: 'p1', cycleId: 'c-other', harvestType: 'final', biomass: 800, size: 50, price: 70_000 },
      ],
    },
  ];

  const report = assertParity({
    cycle,
    cycles: [cycle],
    ponds,
    harvestRecords,
    feeds: [],
    additives: [],
    expenses: [],
    assets: [],
    timeZone: 'Asia/Jakarta',
    includeComparison: false,
  }, 'harvest edge cases');

  assert.equal(report.ponds[0].endedAt, '2025-09-15');
  assert.equal(report.ponds[1].endedAt, '2025-09-25');
});

test('parity on missing costs, voided/transfer/return rows, multi-pond selections, and partial snapshots', () => {
  const cycle = { id: 'c-fin', cycleName: 'Finance & Selection', status: 'active', stockingStartDate: '2026-01-01' };
  const ponds = [
    {
      id: 'p1',
      pondName: 'Pond A',
      cycleId: 'c-fin',
      cycleStatus: 'ended',
      cycleStartedAt: '2026-01-05',
      cycleEndedAt: '2026-03-01',
      docStart: '2026-01-05',
      initialPopulation: 100_000,
      pondArea: 2000,
      samplings: null,
    },
    {
      id: 'p2',
      pondName: 'Pond B',
      cycleId: 'c-fin',
      cycleStatus: 'ended',
      cycleStartedAt: '2026-01-02',
      cycleEndedAt: '2026-03-10',
      docStart: '2026-01-02',
      initialPopulation: 120_000,
      pondArea: 2500,
      samplings: [{ id: 's1', date: '2026-02-01', mbw: 9.5, feed: 200 }],
    },
    {
      id: 'p3',
      pondName: 'Pond C',
      cycleId: 'c-fin',
      cycleStatus: 'active',
      cycleStartedAt: '2026-01-10',
      docStart: '2026-01-10',
      initialPopulation: 90_000,
      pondArea: 1800,
      samplings: undefined,
    },
  ];

  const harvestRecords = [
    {
      id: 'h1',
      date: '2026-03-01',
      cycleId: 'c-fin',
      ponds: [
        { pondId: 'p1', cycleId: 'c-fin', harvestType: 'final', biomass: 800, size: 50, price: 70_000 },
        { pondId: 'p2', cycleId: 'c-fin', harvestType: 'partial', biomass: 300, size: 60, price: 65_000 },
      ],
    },
    {
      id: 'h-empty',
      date: '2026-03-05',
      cycleId: 'c-fin',
      ponds: [],
    },
  ];

  const feeds = [
    {
      usageHistory: [
        { cycleId: 'c-fin', pondId: 'p1', quantity: 100, totalCost: 1_800_000 },
        // Transfer row must be excluded
        { cycleId: 'c-fin', pondId: 'p1', source: 'treatmentMixProduction', quantity: 50, totalCost: 900_000 },
        // Signed return/correction row
        { cycleId: 'c-fin', pondId: 'p1', quantity: -10, totalCost: -180_000 },
        // Missing cost row on p2
        { cycleId: 'c-fin', pondId: 'p2', quantity: 20 },
        // Zero saved cost (valid, not missing)
        { cycleId: 'c-fin', pondId: 'p3', quantity: 5, totalCost: 0 },
      ],
    },
    { usageHistory: undefined },
  ];

  const additives = [
    {
      usageHistory: [
        { cycleId: 'c-fin', pondId: 'p1', quantity: 2, totalCost: 50_000 },
        { cycleId: 'c-fin', pondId: 'p2', quantity: 3 },
      ],
    },
  ];

  const expenses = [
    { cycleId: 'c-fin', category: 'Repairs', amount: 500_000, pondAllocations: [{ pondId: 'p1', cycleId: 'c-fin', amount: 200_000 }, { pondId: 'p2', cycleId: 'c-fin', amount: 300_000 }] },
    { cycleId: 'c-fin', category: 'Electricity', amount: 1_000_000, pondAllocations: [{ pondId: 'p1', cycleId: 'c-fin', amount: 400_000 }, { pondId: 'p2', cycleId: 'c-fin', amount: 600_000 }] },
    { cycleId: 'c-fin', category: 'Electricity', amount: 900_000, voided: true },
    { cycleId: 'c-fin', category: 'Equipment', amount: 5_000_000 },
    { cycleId: 'c-fin', category: 'Loan Payment', amount: 2_000_000 },
  ];

  const baseInput = {
    cycle,
    cycles: [cycle],
    ponds,
    harvestRecords,
    feeds,
    additives,
    expenses,
    assets: [],
    timeZone: 'Asia/Jakarta',
    includeComparison: true,
  };

  // Full cycle (with missing costs on p2)
  const full = assertParity(baseInput, 'full cycle with missing costs and voided/transfer/return rows');
  assert.ok(full.notes.some((n) => n.key === 'missingFeedCost'));
  assert.ok(full.notes.some((n) => n.key === 'missingAdditiveCost'));

  // Single pond selection (p1 has no missing costs)
  const single = assertParity({ ...baseInput, pondId: 'p1' }, 'single pond selection');
  assert.equal(single.ponds.length, 1);
  assert.ok(!single.notes.some((n) => n.key === 'missingFeedCost'));

  // Multi-pond selection with duplicate IDs (p1 + p2 both ended -> closedAt computed)
  const multi = assertParity({ ...baseInput, pondIds: ['p1', 'p2', 'p1'] }, 'multi-pond selection');
  assert.deepEqual(multi.ponds.map((p) => p.id), ['p1', 'p2']);
  assert.equal(multi.cycle.stockingStartDate, '2026-01-02');
  assert.equal(multi.cycle.closedAt, '2026-03-10');

  // Empty pondIds selection
  const empty = assertParity({ ...baseInput, pondIds: [] }, 'empty pondIds selection');
  assert.equal(empty.ponds.length, 0);
  assert.ok(empty.notes.some((n) => n.key === 'noPonds'));

  // Partial / reconnecting empty snapshot
  assertParity({
    cycle: { id: 'c-empty', cycleName: 'Empty', status: 'planning' },
    cycles: [],
    ponds: [],
    harvestRecords: [],
    feeds: [],
    additives: [],
    expenses: [],
    assets: [],
    includeComparison: true,
  }, 'empty reconnecting snapshot');
});

test('bounded work-count check: zero calculatePondMetricsWithHarvest calls and O(H), O(S), O(U) single-pass scans', () => {
  let metricsCalls = 0;
  let withFinalHarvestDatesCalls = 0;

  const pondCalcsPath = path.resolve(root, 'shared/pondCalculations.ts');
  const harvestCalcsPath = path.resolve(root, 'shared/harvestCalculations.ts');

  const instrumentedLoad = createTsLoader({
    [pondCalcsPath]: (exportsObj) => ({
      ...exportsObj,
      calculatePondMetricsWithHarvest: (...args) => {
        metricsCalls += 1;
        return exportsObj.calculatePondMetricsWithHarvest(...args);
      },
    }),
    [harvestCalcsPath]: (exportsObj) => ({
      ...exportsObj,
      withFinalHarvestDates: (...args) => {
        withFinalHarvestDatesCalls += 1;
        return exportsObj.withFinalHarvestDates(...args);
      },
    }),
  });

  const instrumentedCycleReport = instrumentedLoad(path.join(root, 'web/src/lib/cycleReport.ts'));

  const P = 40;
  const DAYS = 95;
  const timeZone = 'Asia/Jakarta';
  const todayKey = farmDate.getFarmDateKey(new Date(), timeZone);
  const start = farmDate.shiftDateKey(todayKey, -DAYS);
  const cycle = { id: 'c-work', cycleName: 'Work Count Cycle', status: 'active', blockIds: ['b1'], stockingStartDate: start };

  let samplingIndexReads = 0;
  let harvestPondsPropReads = 0;
  let harvestLineIndexReads = 0;
  let feedUsageIndexReads = 0;
  let additiveUsageIndexReads = 0;

  const countArrayReads = (arr, onIndexRead) => new Proxy(arr, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) onIndexRead();
      return Reflect.get(target, prop, receiver);
    },
  });

  const ponds = [];
  const harvestRecords = [];
  const rawFeedUsage = [];
  const rawAdditiveUsage = [];

  for (let p = 0; p < P; p += 1) {
    const pondId = `pond-${p}`;
    const rawSamplings = [];
    for (let d = 1; d <= DAYS; d += 1) {
      const date = farmDate.shiftDateKey(start, d);
      rawSamplings.push({
        id: `s-${p}-${d}`,
        date,
        mbw: d % 7 === 0 ? 1 + d * 0.2 : null,
        phMorning: 7.9,
        feedData: { totalDailyFeed: 25, feedingResponse: 'normal', cycleId: cycle.id, pondCycleId: pondId },
      });
      rawFeedUsage.push({ pondId, cycleId: cycle.id, quantity: 25, totalCost: 450_000 });
    }
    rawAdditiveUsage.push({ pondId, cycleId: cycle.id, quantity: 2, totalCost: 50_000 });

    ponds.push({
      id: pondId,
      pondName: `Pond ${p + 1}`,
      blockId: 'b1',
      pondArea: 2500,
      initialPopulation: 200_000,
      initialWeight: 0.5,
      docStart: start,
      cycleId: cycle.id,
      pondCycleId: pondId,
      cycleStatus: 'active',
      samplings: countArrayReads(rawSamplings, () => { samplingIndexReads += 1; }),
    });

    for (const kind of ['partial', 'final']) {
      const rawRecord = {
        id: `h-${p}-${kind}`,
        date: farmDate.shiftDateKey(start, kind === 'partial' ? 60 : 90),
        cycleId: cycle.id,
        ponds: countArrayReads(
          [{ pondId, cycleId: cycle.id, pondCycleId: pondId, harvestType: kind, biomass: 500, size: 50, price: 70_000 }],
          () => { harvestLineIndexReads += 1; },
        ),
      };
      harvestRecords.push(new Proxy(rawRecord, {
        get(target, prop, receiver) {
          if (prop === 'ponds') harvestPondsPropReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }));
    }
  }

  const H = harvestRecords.length; // 80
  const U_FEED = rawFeedUsage.length; // 3800
  const U_ADD = rawAdditiveUsage.length; // 40

  const report = instrumentedCycleReport.buildWebCycleReport({
    cycle,
    cycles: [cycle],
    ponds,
    harvestRecords,
    feeds: [{ usageHistory: countArrayReads(rawFeedUsage, () => { feedUsageIndexReads += 1; }) }],
    additives: [{ usageHistory: countArrayReads(rawAdditiveUsage, () => { additiveUsageIndexReads += 1; }) }],
    expenses: [],
    assets: [],
    timeZone,
    includeComparison: false,
  });

  assert.equal(report.ponds.length, P);
  assert.equal(metricsCalls, 0, 'calculatePondMetricsWithHarvest must not be called');
  assert.equal(withFinalHarvestDatesCalls, 0, 'withFinalHarvestDates must not be called per pond');
  // O(H) instead of O(P * H): each harvest line is scanned once (80 vs 9,600+) and record.ponds read at most twice (loop + spread)
  assert.equal(harvestLineIndexReads, H, `expected single-pass harvest line reads (${H}), got ${harvestLineIndexReads}`);
  assert.ok(harvestPondsPropReads <= 2 * H, `expected O(H) <= ${2 * H} harvest .ponds reads, got ${harvestPondsPropReads}`);
  // O(S) single pass over each pond's samplings
  assert.equal(samplingIndexReads, P * DAYS, `expected single-pass sampling reads (${P * DAYS}), got ${samplingIndexReads}`);
  // O(U) single pass over feed and additive usageHistory
  assert.equal(feedUsageIndexReads, U_FEED, `expected single-pass feed usage reads (${U_FEED}), got ${feedUsageIndexReads}`);
  assert.equal(additiveUsageIndexReads, U_ADD, `expected single-pass additive usage reads (${U_ADD}), got ${additiveUsageIndexReads}`);
});
