const test = require('node:test');
const assert = require('node:assert/strict');
require('../scripts/register-typescript.cjs');
const farmDate = require('./farmDate.ts');
const pondCalcs = require('./pondCalculations.ts');
const {
  calculatePondMetricsWithHarvest,
  evaluateDailyFeedRateBiomass,
  getConsecutiveQualifyingFeedRateBiomass,
  getFeedRateFromMbw,
  getMortalityPopulationDeduction,
  getPondBaselinePopulation,
  getPondCurrentDoc,
  getPondInitialPopulation,
  getPondInitialWeight,
  getPondTotalFeedConsumed,
  getSamplingMbw,
  isBaselineSampling,
  selectCanonicalFeedRecord,
  toFiniteNumber,
  calculateAdg,
} = pondCalcs;

test('a pond calculation reuses its growth timeline and does not repeatedly format dates during sorting', () => {
  const pond = { docStart: '2026-08-01', initialPopulation: 100000, initialWeight: 0.01, cycleId: 'cycle-1',
    samplings: Array.from({ length: 80 }, (_, day) => ({ id: `sample-${day}`, date: new Date(Date.UTC(2026, 7, day + 1, 5)).toISOString(),
      mbw: 0.2 + day * 0.2, mortality: 0,
      feedData: { totalDailyFeed: String(1 + day * 0.3), feedingResponse: 'normal', cycleId: 'cycle-1' } })), mortalityRecords: [] };
  const original = Intl.DateTimeFormat.prototype.formatToParts;
  let conversions = 0, result;
  Intl.DateTimeFormat.prototype.formatToParts = function (...args) { conversions++; return original.apply(this, args); };
  try { result = calculatePondMetricsWithHarvest(pond, 'Asia/Jakarta', { now: new Date('2026-10-28T05:00:00Z'), currentDateKey: '2026-10-28' }); }
  finally { Intl.DateTimeFormat.prototype.formatToParts = original; }
  // Work budget rather than a machine-dependent millisecond threshold. The
  // previous implementation required 721 conversions for the same 80 records.
  assert.ok(conversions <= 500, `${conversions} date conversions for 80 records`);
  assert.ok(Math.abs(result.adg - 0.2) < 1e-10);
  assert.ok(Math.abs(result.totalFeedConsumed - 1028) < 1e-10);
  assert.equal(result.latestValidMbwSampling, pond.samplings[79]);
  assert.equal(pond.samplings.length, 80);
});

// Independent reference implementation matching the original unoptimized semantics
// (explicit recursive calculatePondMetricsWithHarvest with skipFrOverride per FR day).
function createReferenceCalculator() {
  const refValidTime = (d) => {
    if (!d) return null;
    const t = new Date(d).getTime();
    return Number.isFinite(t) ? t : null;
  };
  const refSortByDateAsc = (arr) => [...arr].sort((a, b) => (refValidTime(a.date) ?? 0) - (refValidTime(b.date) ?? 0));
  const refClamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const refMedian = (vals) => {
    if (!vals.length) return 0;
    const s = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
  };
  const refDefaultRate = (doc, band) => {
    if (band === 'low_survival') return doc <= 10 ? 0.008 : doc <= 30 ? 0.005 : 0.0025;
    if (band === 'high_survival') return doc <= 10 ? 0.0015 : doc <= 30 ? 0.001 : 0.0005;
    return doc <= 10 ? 0.004 : doc <= 30 ? 0.003 : 0.0015;
  };
  const refMortalityModel = (pond, currentDoc) => {
    const completedCycles = toFiniteNumber(pond.historicalBenchmark?.completedCycleCount);
    const historicalSurvival = toFiniteNumber(pond.historicalBenchmark?.averageSurvivalRate);
    const historicalDoc = toFiniteNumber(pond.historicalBenchmark?.averageCycleDoc) || 120;
    if (completedCycles >= 3 && historicalSurvival >= 50 && historicalSurvival < 100 && historicalDoc > 0) {
      const expectedDailyRate = refClamp(1 - Math.pow(historicalSurvival / 100, 1 / historicalDoc), 0.0001, 0.01);
      const uncertainty = Math.max(0.00075, expectedDailyRate * 0.35);
      return {
        expectedDailyRate,
        lowSurvivalDailyRate: refClamp(expectedDailyRate + uncertainty, 0.0002, 0.015),
        highSurvivalDailyRate: refClamp(expectedDailyRate - uncertainty, 0.0001, 0.01),
        calibrated: true,
      };
    }
    return {
      expectedDailyRate: refDefaultRate(currentDoc, 'expected'),
      lowSurvivalDailyRate: refDefaultRate(currentDoc, 'low_survival'),
      highSurvivalDailyRate: refDefaultRate(currentDoc, 'high_survival'),
      calibrated: false,
    };
  };
  const refRetention = (model, startDoc, days, band) => {
    if (model.calibrated) {
      const rate = band === 'expected' ? model.expectedDailyRate : band === 'low_survival' ? model.lowSurvivalDailyRate : model.highSurvivalDailyRate;
      return Math.pow(1 - rate, days);
    }
    let retention = 1;
    for (let d = 1; d <= days; d += 1) retention *= 1 - refDefaultRate(startDoc + d, band);
    return retention;
  };

  function refEvaluateDailyFr(pond, dateKey, timeZone) {
    const harvestDate = farmDate.normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
    const harvestDates = harvestDate && harvestDate <= dateKey ? [harvestDate] : [];
    const hasHarvestAggregate = toFiniteNumber(pond.totalHarvestedPopulation) > 0 || toFiniteNumber(pond.totalHarvestedBiomass) > 0;
    if (hasHarvestAggregate && harvestDates.length === 0) return null;
    const baselineDate = farmDate.normalizeFarmDateKey(pond.baselineDate, timeZone);
    const knownDates = [...harvestDates, ...(baselineDate ? [baselineDate] : [])].sort();
    const latestKnown = knownDates.length > 0 ? knownDates[knownDates.length - 1] : null;
    if (latestKnown && dateKey <= latestKnown) return null;

    const feedRecordsOnDate = (pond.samplings || []).filter((s) =>
      !isBaselineSampling(s) && farmDate.normalizeFarmDateKey(s.date, timeZone) === dateKey && Boolean(s.feedData),
    );
    if (feedRecordsOnDate.length === 0) return null;

    const validSamplingsOnOrBefore = (pond.samplings || [])
      .filter((s) => !isBaselineSampling(s) && getSamplingMbw(s) > 0)
      .flatMap((sampling) => {
        const d = farmDate.normalizeFarmDateKey(sampling.date, timeZone);
        return d !== null && d <= dateKey ? [{ sampling, date: d }] : [];
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (refValidTime(a.sampling.date) ?? 0) - (refValidTime(b.sampling.date) ?? 0))
      .map((item) => item.sampling);
    if (validSamplingsOnOrBefore.length === 0) return null;

    const mbw = getSamplingMbw(validSamplingsOnOrBefore[validSamplingsOnOrBefore.length - 1]);
    if (mbw <= 0) return null;
    const feedRatePercent = getFeedRateFromMbw(mbw);
    if (!feedRatePercent || feedRatePercent <= 0) return null;

    const unique = [];
    const seenIds = new Set();
    for (const s of feedRecordsOnDate) {
      if (s.id) {
        if (seenIds.has(s.id)) continue;
        seenIds.add(s.id);
      }
      unique.push(s);
    }
    for (const s of unique) {
      const rCycleId = s.feedData?.cycleId || s.cycleId;
      const rPondCycleId = s.feedData?.pondCycleId || s.pondCycleId;
      if (pond.cycleId && rCycleId && pond.cycleId !== rCycleId) return null;
      if (pond.pondCycleId && rPondCycleId && pond.pondCycleId !== rPondCycleId) return null;
    }
    const canonical = selectCanonicalFeedRecord(unique);
    if (!canonical || !canonical.feedData) return null;
    const resp = canonical.feedData.feedingResponse;
    if (resp === 'weak' || resp === 'strong') return null;
    const dailyFeedTotal = Math.max(0, toFiniteNumber(canonical.feedData.totalDailyFeed));
    if (dailyFeedTotal <= 0) return null;

    const frBiomassKg = dailyFeedTotal / (feedRatePercent / 100);
    const samplingsToDate = (pond.samplings || []).filter((s) => {
      const d = farmDate.normalizeFarmDateKey(s.date, timeZone);
      return d !== null && d <= dateKey;
    });
    const mortalityRecordsToDate = (pond.mortalityRecords || []).filter((m) => {
      const d = farmDate.normalizeFarmDateKey(m.date, timeZone);
      return d !== null && d <= dateKey;
    });
    const postHarvestDate = farmDate.normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
    const hasFuturePostHarvest = postHarvestDate !== null && postHarvestDate > dateKey;
    const pondAsOfDate = {
      ...pond,
      samplings: samplingsToDate,
      mortalityRecords: mortalityRecordsToDate,
      ...(hasFuturePostHarvest ? {
        postHarvestBaselineDate: null,
        postHarvestRemainingBiomass: null,
        postHarvestRemainingPopulation: null,
        postHarvestReferenceSamplingId: null,
        postHarvestReferenceSamplingDate: null,
        postHarvestReferenceMbw: null,
        totalHarvestedPopulation: 0,
        totalHarvestedBiomass: 0,
      } : {}),
    };
    const normalMetrics = refCalculate(pondAsOfDate, timeZone, {
      now: new Date(`${dateKey}T12:00:00Z`),
      currentDateKey: dateKey,
      skipFrOverride: true,
    });
    const normalBiomassKg = normalMetrics.currentBiomass;
    if (normalBiomassKg <= 0) return null;
    if (Math.abs(frBiomassKg - normalBiomassKg) / normalBiomassKg > 0.10 + 1e-9) return null;
    return { dateKey, frBiomassKg, normalBiomassKg, feedKg: dailyFeedTotal, feedRatePercent, mbw };
  }

  function refConsecutiveFr(pond, currentDateKey, timeZone) {
    const harvestDate = farmDate.normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
    const harvestDates = harvestDate && harvestDate <= currentDateKey ? [harvestDate] : [];
    const hasHarvestAggregate = toFiniteNumber(pond.totalHarvestedPopulation) > 0 || toFiniteNumber(pond.totalHarvestedBiomass) > 0;
    if (hasHarvestAggregate && harvestDates.length === 0) return null;
    const baselineDate = farmDate.normalizeFarmDateKey(pond.baselineDate, timeZone);
    const knownDates = [...harvestDates, ...(baselineDate ? [baselineDate] : [])].sort();
    const latestKnown = knownDates.length > 0 ? knownDates[knownDates.length - 1] : null;
    const windowStartDateKey = farmDate.shiftDateKey(currentDateKey, -4);
    if (latestKnown && windowStartDateKey <= latestKnown) return null;
    const dailyEstimates = [];
    for (let offset = 4; offset >= 0; offset -= 1) {
      const dk = farmDate.shiftDateKey(currentDateKey, -offset);
      const res = refEvaluateDailyFr(pond, dk, timeZone);
      if (!res) return null;
      dailyEstimates.push(res);
    }
    const sum = dailyEstimates.reduce((acc, item) => acc + item.frBiomassKg, 0);
    return { acceptedBiomass: sum / dailyEstimates.length, dailyEstimates };
  }

  function refCalculate(pond, timeZone, options = {}) {
    const now = options.now || new Date();
    const currentDateKey = farmDate.normalizeFarmDateKey(options.currentDateKey, timeZone)
      || (typeof now === 'string'
        ? farmDate.normalizeFarmDateKey(now, timeZone) || farmDate.getFarmDateKey(new Date(), timeZone)
        : farmDate.getFarmDateKey(now, timeZone));
    const harvestDateKey = farmDate.normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
    if (harvestDateKey && harvestDateKey > currentDateKey) {
      pond = {
        ...pond,
        totalHarvestedPopulation: 0,
        totalHarvestedBiomass: 0,
        postHarvestBaselineDate: null,
        postHarvestRemainingBiomass: null,
        postHarvestRemainingPopulation: null,
        postHarvestReferenceSamplingId: null,
        postHarvestReferenceSamplingDate: null,
        postHarvestReferenceMbw: null,
      };
    }
    const samplings = (pond.samplings || []).filter((sampling) => {
      const dk = farmDate.normalizeFarmDateKey(sampling.date, timeZone);
      return dk === null ? isBaselineSampling(sampling) : dk <= currentDateKey;
    });
    const mortalityRecords = (pond.mortalityRecords || []).filter((record) => {
      const dk = farmDate.normalizeFarmDateKey(record.date, timeZone);
      return dk !== null && dk <= currentDateKey;
    });
    const effectivePond = { ...pond, samplings, mortalityRecords };
    const validSamplings = refSortByDateAsc(
      samplings.filter((s) =>
        getSamplingMbw(s) > 0 || toFiniteNumber(s.mortality) > 0 || toFiniteNumber(s.feed) > 0 || Boolean(s.feedData) || isBaselineSampling(s),
      ),
    );
    const initialPopulation = getPondInitialPopulation(pond);
    const initialWeight = getPondInitialWeight(pond);
    const baselinePopulation = getPondBaselinePopulation(pond);
    const latestSampling = validSamplings[validSamplings.length - 1];
    const latestValidMbwSampling = [...validSamplings].reverse().find((s) => getSamplingMbw(s) > 0);
    const baselineTime = refValidTime(pond.baselineDate) ?? 0;
    const samplingMortality = validSamplings.filter((s) => !isBaselineSampling(s)).reduce((sum, s) => sum + toFiniteNumber(s.mortality), 0);
    const dailyMortality = mortalityRecords.reduce((sum, r) => sum + getMortalityPopulationDeduction(r), 0);
    const postBaselineSamplingMortality = validSamplings
      .filter((s) => !isBaselineSampling(s) && (!baselineTime || (refValidTime(s.date) ?? 0) >= baselineTime))
      .reduce((sum, s) => sum + toFiniteNumber(s.mortality), 0);
    const postBaselineDailyMortality = mortalityRecords
      .filter((r) => !baselineTime || (refValidTime(r.date) ?? 0) >= baselineTime)
      .reduce((sum, r) => sum + getMortalityPopulationDeduction(r), 0);
    const postBaselineMortality = postBaselineSamplingMortality + postBaselineDailyMortality;
    const totalMortality = samplingMortality + dailyMortality;

    let recordBasedPopulation = baselinePopulation !== null
      ? Math.max(0, baselinePopulation - postBaselineMortality)
      : Math.max(0, initialPopulation - totalMortality);
    const totalHarvestedPopulation = Math.max(0, toFiniteNumber(pond.totalHarvestedPopulation));
    recordBasedPopulation = Math.max(0, recordBasedPopulation - totalHarvestedPopulation);

    const latestMbw = getSamplingMbw(latestValidMbwSampling) || toFiniteNumber(pond.baselineMbw) || initialWeight;
    const currentDoc = options.currentDoc === undefined
      ? getPondCurrentDoc(pond, timeZone, now)
      : Math.max(0, Math.floor(toFiniteNumber(options.currentDoc)));
    const hasAgeAnchor = options.currentDoc !== undefined || Boolean(farmDate.normalizeFarmDateKey(pond.docStart, timeZone));
    const postHarvestDateKey = farmDate.normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
    const postHarvestPopulationValue = pond.postHarvestRemainingPopulation;
    const hasPostHarvestPopulationAnchor = postHarvestDateKey !== null
      && postHarvestDateKey <= currentDateKey
      && postHarvestPopulationValue !== undefined
      && postHarvestPopulationValue !== null;
    const postHarvestPopulation = Math.max(0, toFiniteNumber(postHarvestPopulationValue));
    const postHarvestDoc = hasPostHarvestPopulationAnchor ? getPondCurrentDoc(pond, timeZone, postHarvestDateKey) : 0;
    const postHarvestSamplingMortality = hasPostHarvestPopulationAnchor
      ? validSamplings.filter((s) => !isBaselineSampling(s) && (farmDate.normalizeFarmDateKey(s.date, timeZone) ?? '') > postHarvestDateKey)
          .reduce((sum, s) => sum + toFiniteNumber(s.mortality), 0)
      : 0;
    const postHarvestDailyMortality = hasPostHarvestPopulationAnchor
      ? mortalityRecords.filter((r) => (farmDate.normalizeFarmDateKey(r.date, timeZone) ?? '') > postHarvestDateKey)
          .reduce((sum, r) => sum + getMortalityPopulationDeduction(r), 0)
      : 0;
    if (hasPostHarvestPopulationAnchor) {
      recordBasedPopulation = Math.min(recordBasedPopulation, Math.max(0, postHarvestPopulation - postHarvestSamplingMortality - postHarvestDailyMortality));
    }

    let modelDays = currentDoc;
    let modelPopulation = initialPopulation;
    let modelStartDoc = 0;
    const baselineDoc = Math.max(0, toFiniteNumber(pond.baselineDoc));
    const baselineDateKey = farmDate.normalizeFarmDateKey(pond.baselineDate, timeZone);
    if (baselinePopulation !== null && baselineDateKey) {
      modelPopulation = baselinePopulation;
      modelDays = Math.max(0, farmDate.differenceInFarmCalendarDays(currentDateKey, baselineDateKey));
      modelStartDoc = Math.max(0, baselineDoc || currentDoc - modelDays);
    } else if (baselinePopulation !== null && baselineDoc > 0 && currentDoc >= baselineDoc) {
      modelPopulation = baselinePopulation;
      modelDays = currentDoc - baselineDoc;
      modelStartDoc = baselineDoc;
    }
    if (hasPostHarvestPopulationAnchor) {
      modelPopulation = postHarvestPopulation;
      modelDays = Math.max(0, currentDoc - postHarvestDoc);
      modelStartDoc = postHarvestDoc;
    }
    const mortalityModel = refMortalityModel(effectivePond, currentDoc);
    const harvestDeductionFromModel = hasPostHarvestPopulationAnchor ? 0 : totalHarvestedPopulation;
    let biologicalPopulation = null;
    let lowBiologicalPopulation = recordBasedPopulation;
    let highBiologicalPopulation = recordBasedPopulation;
    if (hasAgeAnchor && modelPopulation > 0 && modelDays > 0) {
      biologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, (modelPopulation * refRetention(mortalityModel, modelStartDoc, modelDays, 'expected')) - harvestDeductionFromModel));
      lowBiologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, (modelPopulation * refRetention(mortalityModel, modelStartDoc, modelDays, 'low_survival')) - harvestDeductionFromModel));
      highBiologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, (modelPopulation * refRetention(mortalityModel, modelStartDoc, modelDays, 'high_survival')) - harvestDeductionFromModel));
    }

    // Recent feed cross-check
    let recentFeed = { biomassKg: null, population: null, days: 0, excludedAtypicalDays: 0 };
    if (currentDoc >= 15 && latestMbw >= 1.65) {
      const recordsByDate = new Map();
      for (const s of samplings) {
        if (isBaselineSampling(s) || !s.feedData) continue;
        const dk = farmDate.normalizeFarmDateKey(s.date, timeZone);
        if (!dk) continue;
        const ageDays = farmDate.differenceInFarmCalendarDays(currentDateKey, dk);
        if (ageDays < 0 || ageDays > 6) continue;
        const list = recordsByDate.get(dk) || [];
        list.push(s);
        recordsByDate.set(dk, list);
      }
      const dailyFeed = new Map();
      let excludedAtypicalDays = 0;
      recordsByDate.forEach((records, dk) => {
        const canonical = selectCanonicalFeedRecord(records);
        if (!canonical || !canonical.feedData) return;
        const response = canonical.feedData.feedingResponse;
        if (response === 'weak' || response === 'strong') { excludedAtypicalDays += 1; return; }
        const amount = Math.max(0, toFiniteNumber(canonical.feedData.totalDailyFeed));
        if (amount > 0) dailyFeed.set(dk, amount);
      });
      const recentAmounts = [...dailyFeed.entries()].sort(([l], [r]) => l.localeCompare(r)).slice(-5).map(([, a]) => a);
      const fr = recentAmounts.length >= 3 ? getFeedRateFromMbw(latestMbw) : null;
      if (fr) {
        const biomassKg = refMedian(recentAmounts) / (fr / 100);
        recentFeed = { biomassKg, population: (biomassKg * 1000) / latestMbw, days: recentAmounts.length, excludedAtypicalDays };
      } else {
        recentFeed = { biomassKg: null, population: null, days: recentAmounts.length, excludedAtypicalDays };
      }
    }

    const feedDifference = biologicalPopulation && recentFeed.population
      ? Math.abs(recentFeed.population - biologicalPopulation) / biologicalPopulation
      : Number.POSITIVE_INFINITY;
    const feedAgrees = biologicalPopulation !== null && recentFeed.population !== null && feedDifference <= 0.35;
    let currentPopulation = Math.round(Math.max(0, biologicalPopulation ?? recordBasedPopulation));
    let lowPopulation = Math.min(currentPopulation, Math.round(Math.max(0, biologicalPopulation === null ? recordBasedPopulation : lowBiologicalPopulation)));
    let highPopulation = Math.max(currentPopulation, Math.round(Math.max(0, biologicalPopulation === null ? recordBasedPopulation : highBiologicalPopulation)));
    let method = biologicalPopulation === null ? 'record_only' : 'biological';

    const postHarvestBiomass = pond.postHarvestRemainingBiomass;
    const referenceSamplingId = pond.postHarvestReferenceSamplingId || '';
    const referenceSamplingDate = pond.postHarvestReferenceSamplingDate || '';
    const referenceMbw = toFiniteNumber(pond.postHarvestReferenceMbw);
    const latestSamplingId = latestValidMbwSampling?.id || '';
    const latestSamplingDate = latestValidMbwSampling?.date || '';
    const hasPostHarvestBiomass = postHarvestBiomass !== undefined && postHarvestBiomass !== null;
    const sameReferenceSampling = referenceSamplingId ? latestSamplingId === referenceSamplingId : latestSamplingDate === referenceSamplingDate;
    const referenceMbwUnchanged = referenceMbw <= 0 || Math.abs(latestMbw - referenceMbw) < 0.0001;
    const canUsePostHarvestBiomass = hasPostHarvestBiomass && sameReferenceSampling && referenceMbwUnchanged;
    const populationRemovedAfterBaseline = Math.max(0, postHarvestPopulation - currentPopulation);
    let currentBiomass = canUsePostHarvestBiomass
      ? Math.max(0, toFiniteNumber(postHarvestBiomass) - ((populationRemovedAfterBaseline * latestMbw) / 1000))
      : Math.max(0, (currentPopulation * latestMbw) / 1000);
    if (canUsePostHarvestBiomass) {
      method = 'post_harvest';
      lowPopulation = currentPopulation;
      highPopulation = currentPopulation;
    }
    let lowEstimateKg = canUsePostHarvestBiomass ? currentBiomass : (lowPopulation * latestMbw) / 1000;
    let highEstimateKg = canUsePostHarvestBiomass ? currentBiomass : (highPopulation * latestMbw) / 1000;

    let frQualification = !options.skipFrOverride ? refConsecutiveFr(effectivePond, currentDateKey, timeZone) : null;
    if (frQualification && frQualification.acceptedBiomass > ((recordBasedPopulation * latestMbw) / 1000) + 1e-9) {
      frQualification = null;
    }
    if (frQualification) {
      const acceptedBiomass = frQualification.acceptedBiomass;
      const normalPopulation = currentPopulation;
      const normalLowPopulation = lowPopulation;
      const normalHighPopulation = highPopulation;
      const rawPopulation = latestMbw > 0 ? Math.round((acceptedBiomass * 1000) / latestMbw) : currentPopulation;
      currentPopulation = refClamp(rawPopulation, 0, recordBasedPopulation);
      currentBiomass = acceptedBiomass;
      const lowRatio = (currentPopulation > 0 && normalPopulation > 0) ? normalLowPopulation / normalPopulation : 0.9;
      const highRatio = (currentPopulation > 0 && normalPopulation > 0) ? normalHighPopulation / normalPopulation : 1.1;
      lowPopulation = refClamp(Math.round(currentPopulation * Math.min(1, lowRatio)), 0, currentPopulation);
      highPopulation = refClamp(Math.round(currentPopulation * Math.max(1, highRatio)), currentPopulation, recordBasedPopulation);
      lowEstimateKg = (lowPopulation * latestMbw) / 1000;
      highEstimateKg = (highPopulation * latestMbw) / 1000;
      method = 'biological_feed';
    }

    const warnings = [];
    if (!hasAgeAnchor) warnings.push('age_missing_record_only');
    if (hasAgeAnchor && biologicalPopulation !== null) warnings.push('mortality_logs_are_minimum');
    if (!frQualification && currentDoc >= 15 && recentFeed.days < 3) warnings.push('recent_feed_cross_check_unavailable');
    if (!frQualification && recentFeed.population !== null && !feedAgrees) warnings.push('feed_biomass_disagreement');
    if (recentFeed.excludedAtypicalDays > 0) warnings.push('atypical_feed_days_excluded');
    const confidence = frQualification !== null || method === 'post_harvest' || mortalityModel.calibrated || baselinePopulation !== null ? 'medium' : 'low';
    const totalFeedConsumed = Math.max(0, getPondTotalFeedConsumed(effectivePond));
    const adjustedSR = initialPopulation > 0 ? (currentPopulation / initialPopulation) * 100 : 0;
    const totalHarvestedBiomass = toFiniteNumber(pond.totalHarvestedBiomass);
    const producedBiomass = currentBiomass + totalHarvestedBiomass;
    const adjustedFCR = producedBiomass > 0 ? totalFeedConsumed / producedBiomass : 0;
    const initialBiomass = (initialPopulation * initialWeight) / 1000;
    const biomassGain = producedBiomass - initialBiomass;
    const biomassGainFCR = biomassGain > 0 ? totalFeedConsumed / biomassGain : 0;
    const samplingMortalityWeight = validSamplings.filter((s) => !isBaselineSampling(s)).reduce((sum, s) => sum + (toFiniteNumber(s.mortality) * getSamplingMbw(s)) / 1000, 0);
    const dailyMortalityWeight = mortalityRecords.reduce((sum, r) => sum + (getMortalityPopulationDeduction(r) * Math.max(0, toFiniteNumber(r.mbwAtRecord))) / 1000, 0);

    return {
      currentBiomass,
      currentPopulation,
      adjustedSR: Math.max(0, adjustedSR),
      totalFeedConsumed,
      adjustedFCR: Math.max(0, adjustedFCR),
      biomassGainFCR: Math.max(0, biomassGainFCR),
      latestMbw,
      size: latestMbw > 0 ? Math.round(1000 / latestMbw) : 0,
      adg: calculateAdg(effectivePond, timeZone),
      doc: currentDoc,
      totalMortality,
      totalMortalityWeight: samplingMortalityWeight + dailyMortalityWeight,
      biomassEstimate: {
        bestEstimateKg: currentBiomass,
        lowEstimateKg,
        highEstimateKg,
        bestPopulation: currentPopulation,
        lowPopulation,
        highPopulation,
        recordBasedPopulation,
        biologicalPopulation: biologicalPopulation === null ? null : Math.round(biologicalPopulation),
        feedBasedBiomassKg: frQualification ? currentBiomass : recentFeed.biomassKg,
        feedBasedPopulation: frQualification ? currentPopulation : (recentFeed.population === null ? null : Math.round(recentFeed.population)),
        recentFeedDays: frQualification ? Math.max(5, recentFeed.days) : recentFeed.days,
        expectedSurvivalPercent: initialPopulation > 0 ? (currentPopulation / initialPopulation) * 100 : 0,
        lowSurvivalPercent: initialPopulation > 0 ? (lowPopulation / initialPopulation) * 100 : 0,
        highSurvivalPercent: initialPopulation > 0 ? (highPopulation / initialPopulation) * 100 : 0,
        expectedDailyMortalityRatePercent: mortalityModel.expectedDailyRate * 100,
        confidence,
        method,
        warnings,
      },
      latestSampling,
      latestValidMbwSampling,
    };
  }

  return { refCalculate, refEvaluateDailyFr, refConsecutiveFr };
}

function buildSyntheticPond(seed, days, overrides = {}) {
  const docStart = overrides.docStart ?? '2026-01-01';
  const initialPopulation = overrides.initialPopulation ?? (150_000 + (seed % 7) * 20_000);
  const samplings = [];
  const mortalityRecords = [];
  for (let d = 1; d <= days; d += 1) {
    const dk = farmDate.shiftDateKey(docStart, d);
    const mbw = d % 7 === 0 ? Number((0.6 + d * 0.21 + (seed % 3) * 0.05).toFixed(2)) : null;
    const latestMbw = 0.6 + Math.floor(d / 7) * 7 * 0.21 + (seed % 3) * 0.05;
    const fr = getFeedRateFromMbw(Math.max(1.7, latestMbw)) || 3.5;
    const approxBio = (initialPopulation * Math.pow(0.998, d) * Math.max(1.7, latestMbw)) / 1000;
    const feedFactor = overrides.feedFactor ?? (0.96 + (seed % 5) * 0.015);
    const dailyFeed = Number((approxBio * (fr / 100) * feedFactor).toFixed(2));
    samplings.push({
      id: `s-${seed}-${d}`,
      date: overrides.useIsoTimestamps ? `${dk}T18:30:00Z` : dk,
      mbw,
      mortality: d % 11 === 0 ? 12 : 0,
      feedData: {
        totalDailyFeed: dailyFeed,
        feedingResponse: 'normal',
        cycleId: 'cycle-1',
        pondCycleId: `pc-${seed}`,
      },
      cycleId: 'cycle-1',
      pondCycleId: `pc-${seed}`,
    });
    if (d % 2 === 0) {
      mortalityRecords.push({
        id: `m-${seed}-${d}`,
        date: overrides.useIsoTimestamps ? `${dk}T19:00:00Z` : dk,
        observationType: d % 6 === 0 ? 'observed_recovered' : d % 10 === 0 ? 'none_observed' : 'estimated_total',
        count: 10 + (d % 9),
        mbwAtRecord: Number(Math.max(0.5, latestMbw).toFixed(2)),
        cycleId: 'cycle-1',
        pondCycleId: `pc-${seed}`,
      });
    }
  }
  return {
    id: `pond-${seed}`,
    pondName: `Pond ${seed}`,
    docStart,
    initialPopulation,
    initialWeight: 0.5,
    cycleId: 'cycle-1',
    pondCycleId: `pc-${seed}`,
    samplings,
    mortalityRecords,
    ...overrides.extra,
  };
}

test('exact deep-equal parity across 120+ synthetic ponds covering FR, harvests, baselines, DST, duplicates, and corrupt snapshots', () => {
  const { refCalculate, refEvaluateDailyFr, refConsecutiveFr } = createReferenceCalculator();
  const cases = [];

  // 1. 30 FR-qualifying ponds across DOC 25..115 (some calibrated, some uncalibrated)
  for (let i = 0; i < 30; i += 1) {
    const days = 25 + i * 3;
    const extra = i % 3 === 0 ? {
      historicalBenchmark: { completedCycleCount: 4, averageSurvivalRate: 78, averageCycleDoc: 110, averageFinalMbwG: 22 },
    } : {};
    const pond = buildSyntheticPond(i, days, { extra });
    const asOf = farmDate.shiftDateKey('2026-01-01', days);
    cases.push({ label: `fr-qual-${i}`, pond, tz: 'Asia/Jakarta', opts: { now: new Date(`${asOf}T10:00:00Z`), currentDateKey: asOf } });
  }

  // 2. 20 non-FR-qualifying ponds (gaps, weak/strong response, >10% mismatch, over-cap mortality, skipFrOverride)
  for (let i = 0; i < 20; i += 1) {
    const days = 50 + i * 2;
    const pond = buildSyntheticPond(100 + i, days, { feedFactor: i % 4 === 0 ? 1.25 : i % 4 === 1 ? 0.82 : 1.0 });
    if (i % 4 === 2) pond.samplings.splice(pond.samplings.length - 3, 1); // calendar gap
    if (i % 4 === 3) pond.samplings[pond.samplings.length - 2].feedData.feedingResponse = i % 8 === 3 ? 'weak' : 'strong';
    if (i === 18) pond.mortalityRecords.push({ id: 'huge-m', date: farmDate.shiftDateKey('2026-01-01', days), observationType: 'estimated_total', count: 80_000, mbwAtRecord: 12 });
    const asOf = farmDate.shiftDateKey('2026-01-01', days);
    cases.push({
      label: `non-fr-${i}`,
      pond,
      tz: 'Asia/Jakarta',
      opts: { now: new Date(`${asOf}T10:00:00Z`), currentDateKey: asOf, skipFrOverride: i === 19 },
    });
  }

  // 3. 15 partial & final harvest ponds (post-harvest anchor, future harvest clearing, aggregate without baseline date, finalHarvestDates)
  for (let i = 0; i < 15; i += 1) {
    const days = 75 + i;
    const harvestDate = farmDate.shiftDateKey('2026-01-01', i < 5 ? 60 : i < 10 ? 90 : 70);
    const asOf = farmDate.shiftDateKey('2026-01-01', days);
    const extra = i < 5
      ? {
          totalHarvestedPopulation: 25_000,
          totalHarvestedBiomass: 350,
          postHarvestBaselineDate: harvestDate,
          postHarvestRemainingPopulation: 95_000,
          postHarvestRemainingBiomass: 1300,
          postHarvestReferenceSamplingId: i % 2 === 0 ? `s-${200 + i}-70` : '',
          postHarvestReferenceSamplingDate: farmDate.shiftDateKey('2026-01-01', 70),
          postHarvestReferenceMbw: i === 0 ? 15.3 : 0,
        }
      : i < 10
        ? {
            // Future harvest beyond asOf must be cleared cleanly
            totalHarvestedPopulation: 40_000,
            totalHarvestedBiomass: 600,
            postHarvestBaselineDate: harvestDate,
            postHarvestRemainingPopulation: 50_000,
            postHarvestRemainingBiomass: 700,
          }
        : {
            totalHarvestedPopulation: 15_000,
            totalHarvestedBiomass: 200,
            postHarvestBaselineDate: i === 10 ? null : harvestDate,
            finalHarvestDates: i >= 12 ? [farmDate.shiftDateKey('2026-01-01', 68), farmDate.shiftDateKey('2026-01-01', 72)] : null,
          };
    const pond = buildSyntheticPond(200 + i, days, { extra });
    cases.push({ label: `harvest-${i}`, pond, tz: 'Australia/Melbourne', opts: { now: new Date(`${asOf}T06:00:00Z`), currentDateKey: asOf } });
  }

  // 4. 15 mid-cycle baseline ponds (including dateless baseline samplings!)
  for (let i = 0; i < 15; i += 1) {
    const days = 65 + i;
    const baseDate = farmDate.shiftDateKey('2026-01-01', 35);
    const asOf = farmDate.shiftDateKey('2026-01-01', days);
    const pond = buildSyntheticPond(300 + i, days, {
      extra: {
        baselineDate: i % 5 === 0 ? null : baseDate,
        baselineDoc: 35,
        baselineMbw: 6.2,
        baselineEstimatedPopulation: i % 3 === 0 ? 130_000 : null,
        baselineSurvivalRate: i % 3 === 1 ? 82 : null,
        baselineCumulativeFeed: i % 2 === 0 ? 900 : 0,
      },
    });
    pond.samplings.unshift({
      id: `base-${i}`,
      date: i % 4 === 0 ? undefined : baseDate,
      mbw: 6.2,
      feed: 900,
      cumulativeFeedToDate: 900,
      estimatedPopulation: i % 3 === 2 ? 125_000 : undefined,
      isBaselineEstimate: true,
      source: 'midcycle_onboarding',
    });
    cases.push({ label: `baseline-${i}`, pond, tz: 'Asia/Jakarta', opts: { now: new Date(`${asOf}T10:00:00Z`), currentDateKey: asOf } });
  }

  // 5. 15 DST, timezone, rollover, and ISO timestamp ponds (including Pacific/Honolulu where 12:00Z is 02:00 local!)
  const tzMatrix = [
    ['Australia/Melbourne', '2026-10-04T02:30:00+11:00', '2026-07-20'],
    ['Australia/Melbourne', '2026-04-05T02:30:00+10:00', '2026-01-20'],
    ['America/Los_Angeles', '2026-03-08T10:30:00Z', '2026-01-05'],
    ['America/Los_Angeles', '2026-11-01T09:30:00Z', '2026-08-15'],
    ['Pacific/Honolulu', '2026-04-10T12:00:00Z', '2026-01-15'],
    ['Pacific/Kiritimati', '2026-04-10T12:00:00Z', '2026-01-15'],
    ['Asia/Jakarta', '2026-04-10T19:30:00Z', '2026-01-15'],
  ];
  for (let i = 0; i < 15; i += 1) {
    const [tz, nowIso, docStart] = tzMatrix[i % tzMatrix.length];
    const pond = buildSyntheticPond(400 + i, 85, { docStart, useIsoTimestamps: i % 2 === 0 });
    const opts = i % 3 === 0
      ? { now: new Date(nowIso) }
      : i % 3 === 1
        ? { now: nowIso.slice(0, 10), currentDoc: 70 }
        : { now: new Date(nowIso), currentDateKey: farmDate.getFarmDateKey(new Date(nowIso), tz) };
    cases.push({ label: `tz-dst-${i}`, pond, tz, opts });
  }

  // 6. 15 duplicate same-day samplings, unsorted arrays, and cycle mismatches
  for (let i = 0; i < 15; i += 1) {
    const days = 55;
    const pond = buildSyntheticPond(500 + i, days);
    const dupDay = farmDate.shiftDateKey('2026-01-01', days - 2);
    pond.samplings.push(
      { id: 'dup-a', date: `${dupDay}T08:00:00Z`, mbw: 11.2, feedData: { totalDailyFeed: 40, feedingResponse: 'normal', cycleId: 'cycle-1' } },
      { id: 'dup-b', date: `${dupDay}T14:00:00Z`, mbw: 11.5, feedData: { totalDailyFeed: 42, feedingResponse: 'normal', cycleId: i % 3 === 0 ? 'other-cycle' : 'cycle-1' } },
      { id: 'dup-a', date: `${dupDay}T15:00:00Z`, feedData: { totalDailyFeed: 99, feedingResponse: 'weak', cycleId: 'other-cycle' } },
    );
    pond.samplings.reverse();
    pond.mortalityRecords.reverse();
    const asOf = farmDate.shiftDateKey('2026-01-01', days);
    cases.push({ label: `dup-unsorted-${i}`, pond, tz: 'Asia/Jakarta', opts: { now: new Date(`${asOf}T10:00:00Z`), currentDateKey: asOf } });
  }

  // 7. 15 partial/corrupt/edge snapshots
  const edgePonds = [
    { docStart: null, initialPopulation: 0, samplings: [], mortalityRecords: [] },
    { docStart: '2026-01-01', initialStock: '100000', initialWeight: '0,5', samplings: [{ date: '2026-01-15', abw: '3,5', feed: '12,5', mortality: '-5' }] },
    { docStart: 'invalid', initialPopulation: 50000, samplings: [{ date: '2026-02-30', mbw: 12, feed: 20 }, { date: 'invalid', mbw: 10 }] },
    { docStart: '2026-01-01', initialPopulation: 100000, baselineMbw: -2, samplings: [{ date: '2026-01-20', mbw: 0, mortality: 10, feed: -3 }] },
    { docStart: '2026-01-01', initialPopulation: 100000, samplings: [{ date: '2026-01-15', mbw: 5, feedData: { totalDailyFeed: 0 } }] },
    { docStart: '2026-01-01', initialPopulation: 100000, samplings: [{ date: undefined, feedData: { totalDailyFeed: 15 } }, { date: '2026-01-15', mbw: 4, feedData: { totalDailyFeed: 20 } }] },
  ];
  for (let i = 0; i < 15; i += 1) {
    const pond = edgePonds[i % edgePonds.length];
    cases.push({ label: `edge-${i}`, pond, tz: i % 2 === 0 ? 'UTC' : 'Asia/Jakarta', opts: { now: new Date('2026-02-01T10:00:00Z') } });
  }

  assert.ok(cases.length >= 120, `expected >= 120 synthetic cases, got ${cases.length}`);

  const mirror = require('../functions/shared/orsonDomain/pondCalculations.js');
  let frActivatedCount = 0;
  for (const { label, pond, tz, opts } of cases) {
    const snapshotBefore = JSON.stringify(pond);
    const expected = refCalculate(pond, tz, opts);
    const actual = calculatePondMetricsWithHarvest(pond, tz, opts);
    assert.deepStrictEqual(actual, expected, `calculatePondMetricsWithHarvest mismatch for ${label}`);
    assert.equal(JSON.stringify(pond), snapshotBefore, `input pond mutated for ${label}`);

    // Verify Functions mirror produces exact same result
    const mirrorActual = mirror.calculatePondMetricsWithHarvest(pond, tz, opts);
    assert.deepStrictEqual(mirrorActual, expected, `mirror mismatch for ${label}`);

    if (actual.biomassEstimate.method === 'biological_feed') frActivatedCount += 1;

    // Also verify direct calls to getConsecutiveQualifyingFeedRateBiomass & evaluateDailyFeedRateBiomass
    const dk = opts.currentDateKey || farmDate.getFarmDateKey(opts.now instanceof Date ? opts.now : new Date('2026-02-01T10:00:00Z'), tz);
    assert.deepStrictEqual(
      getConsecutiveQualifyingFeedRateBiomass(pond, dk, tz),
      refConsecutiveFr(pond, dk, tz),
      `getConsecutiveQualifyingFeedRateBiomass mismatch for ${label}`,
    );
    assert.deepStrictEqual(
      evaluateDailyFeedRateBiomass(pond, dk, tz),
      refEvaluateDailyFr(pond, dk, tz),
      `evaluateDailyFeedRateBiomass mismatch for ${label}`,
    );
  }
  assert.ok(frActivatedCount >= 20, `expected >= 20 FR-activated ponds in parity suite, got ${frActivatedCount}`);
});

test('5-day FR qualification avoids 5x recursive recalculation and keeps Intl/Date.parse work O(N)', () => {
  const days = 120;
  const pond = buildSyntheticPond(999, days, { useIsoTimestamps: true });
  const asOf = farmDate.shiftDateKey('2026-01-01', days);
  const opts = { now: new Date(`${asOf}T10:00:00Z`), currentDateKey: asOf };

  const origFormatDesc = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format');
  const origFormatToParts = Intl.DateTimeFormat.prototype.formatToParts;
  const origDateParse = Date.parse;
  let formatCalls = 0;
  let formatToPartsCalls = 0;
  let dateParseCalls = 0;

  Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', {
    configurable: true,
    get() {
      const bound = origFormatDesc.get.call(this);
      return function (...args) {
        formatCalls += 1;
        return bound.apply(this, args);
      };
    },
  });
  Intl.DateTimeFormat.prototype.formatToParts = function (...args) {
    formatToPartsCalls += 1;
    return origFormatToParts.apply(this, args);
  };
  Date.parse = function (...args) {
    dateParseCalls += 1;
    return origDateParse.apply(this, args);
  };

  let result;
  try {
    result = calculatePondMetricsWithHarvest(pond, 'Asia/Jakarta', opts);
  } finally {
    Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', origFormatDesc);
    Intl.DateTimeFormat.prototype.formatToParts = origFormatToParts;
    Date.parse = origDateParse;
  }

  assert.equal(result.biomassEstimate.method, 'biological_feed', 'expected 120-day pond to activate 5-day FR qualification');
  assert.equal(formatToPartsCalls, 0, `expected 0 formatToParts calls on modern dates, got ${formatToPartsCalls}`);
  // 120 samplings + 60 mortality records = 180 ISO records, plus 120 UTC feed date parses + ~12 operational date calls.
  // Before optimization, 5x recursive recalculation + repeated filtering/sorting did > 1800 Intl calls and > 2500 Date parses.
  assert.ok(formatCalls <= 340, `expected bounded O(N) Intl.format calls (<= 340) for 180 ISO records, got ${formatCalls}`);
  assert.ok(dateParseCalls <= 220, `expected bounded O(N) Date.parse calls (<= 220) for 180 ISO records, got ${dateParseCalls}`);
});

test('negative baselineCumulativeFeed clamps to 0 even without baseline samplings', () => {
  const pond = {
    id: 'p-neg-base',
    docStart: '2026-01-01',
    initialStock: 50_000,
    baselineCumulativeFeed: -50,
    baselineMbw: 2.5,
    samplings: [
      { id: 'n1', date: '2026-01-10', feed: 12 },
    ],
  };
  const opts = { now: new Date('2026-01-20T10:00:00Z'), currentDateKey: '2026-01-20' };
  const result = calculatePondMetricsWithHarvest(pond, 'Asia/Jakarta', opts);
  assert.equal(result.totalFeedConsumed, 12);
  assert.equal(result.totalFeedConsumed, getPondTotalFeedConsumed(pond));
});
