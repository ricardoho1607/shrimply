import {
  differenceInFarmCalendarDays,
  getFarmDateKey,
  getFarmOperationalDateKey,
  normalizeFarmDateKey,
  shiftDateKey,
} from './farmDate.ts';

export const DAY_MS = 24 * 60 * 60 * 1000;

export const FEEDING_RESPONSE_VALUES = ['strong', 'normal', 'weak'] as const;
export type FeedingResponse = typeof FEEDING_RESPONSE_VALUES[number];

export interface SharedFeedData {
  totalDailyFeed?: number | string | null;
  feedingResponse?: FeedingResponse | null;
  cycleId?: string | null;
  pondCycleId?: string | null;
}

export interface SharedSampling {
  id?: string;
  date?: string;
  mbw?: number | string | null;
  abw?: number | string | null;
  mortality?: number | string | null;
  feed?: number | string | null;
  feedEntryStatus?: 'not_recorded' | 'fasted' | 'recorded';
  feedData?: SharedFeedData | null;
  cycleId?: string | null;
  pondCycleId?: string | null;
  isBaselineEstimate?: boolean;
  source?: string | null;
  estimatedPopulation?: number | string | null;
  estimatedSurvivalRate?: number | string | null;
  cumulativeFeedToDate?: number | string | null;
}

export type MortalityObservationType = 'estimated_total' | 'observed_recovered' | 'none_observed';

export interface SharedMortalityRecord {
  id?: string;
  date?: string;
  observationType?: MortalityObservationType;
  count?: number | string | null;
  siphonedCount?: number | string | null;
  mortalCount?: number | string | null;
  siponShift?: 'morning' | 'evening' | null;
  mbwAtRecord?: number | string | null;
  notes?: string | null;
  recordedAt?: string | null;
  recordedBy?: string | null;
  cycleId?: string | null;
  cycleName?: string | null;
  pondCycleId?: string | null;
}

export interface SharedPond {
  docStart?: string | null;
  finalHarvestDates?: string[] | null;
  baselineDate?: string | null;
  baselineDoc?: number | string | null;
  baselineMbw?: number | string | null;
  initialPopulation?: number | string | null;
  initialStock?: number | string | null;
  initialWeight?: number | string | null;
  baselineEstimatedPopulation?: number | string | null;
  baselineSurvivalRate?: number | string | null;
  baselineCumulativeFeed?: number | string | null;
  totalHarvestedPopulation?: number | string | null;
  totalHarvestedBiomass?: number | string | null;
  postHarvestBaselineDate?: string | null;
  postHarvestRemainingBiomass?: number | string | null;
  postHarvestRemainingPopulation?: number | string | null;
  postHarvestReferenceSamplingId?: string | null;
  postHarvestReferenceSamplingDate?: string | null;
  postHarvestReferenceMbw?: number | string | null;
  samplings?: SharedSampling[] | null;
  mortalityRecords?: SharedMortalityRecord[] | null;
  historicalBenchmark?: {
    completedCycleCount?: number | string | null;
    averageSurvivalRate?: number | string | null;
    averageCycleDoc?: number | string | null;
    averageFinalMbwG?: number | string | null;
  } | null;
  cycleId?: string | null;
  pondCycleId?: string | null;
}

export interface PondBiomassEstimate {
  bestEstimateKg: number;
  lowEstimateKg: number;
  highEstimateKg: number;
  bestPopulation: number;
  lowPopulation: number;
  highPopulation: number;
  recordBasedPopulation: number;
  biologicalPopulation: number | null;
  feedBasedBiomassKg: number | null;
  feedBasedPopulation: number | null;
  recentFeedDays: number;
  expectedSurvivalPercent: number;
  lowSurvivalPercent: number;
  highSurvivalPercent: number;
  expectedDailyMortalityRatePercent: number;
  confidence: 'low' | 'medium';
  method: 'post_harvest' | 'record_only' | 'biological' | 'biological_feed';
  warnings: string[];
}

export interface PondMetricsWithHarvest {
  currentBiomass: number;
  currentPopulation: number;
  adjustedSR: number;
  totalFeedConsumed: number;
  adjustedFCR: number;
  biomassGainFCR: number;
  latestMbw: number;
  size: number;
  adg: number;
  doc: number;
  totalMortality: number;
  totalMortalityWeight: number;
  biomassEstimate: PondBiomassEstimate;
  latestSampling?: SharedSampling;
  latestValidMbwSampling?: SharedSampling;
}

export interface PondCalculationOptions {
  now?: Date | string;
  currentDoc?: number;
  currentDateKey?: string;
  skipFrOverride?: boolean;
}

export interface FeedBiomassMismatchRecord {
  sampling: SharedSampling;
  date: string | undefined;
  mbw: number;
  feedKg: number;
  feedRatePercent: number;
  recordPopulation: number;
  recordBiomassKg: number;
  feedBasedPopulation: number;
  feedBasedBiomassKg: number;
  differencePercent: number;
}

export interface FeedBiomassMismatchInsight {
  thresholdPercent: number;
  requiredRecords: number;
  triggered: boolean;
  records: FeedBiomassMismatchRecord[];
  latest?: FeedBiomassMismatchRecord;
  averageDifferencePercent: number;
  direction: 'feed_based_higher' | 'feed_based_lower' | 'mixed';
}

export const toFiniteNumber = (value: unknown): number => {
  const parsed = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

export const projectMbwWithTapering = (
  currentMbwInput: number,
  adgInput: number,
  daysInput: number,
  maximumMbwInput = 50,
): number => {
  const currentMbw = Math.max(0, toFiniteNumber(currentMbwInput));
  const adg = toFiniteNumber(adgInput);
  const days = Math.max(0, toFiniteNumber(daysInput));
  if (days <= 0) return currentMbw;
  if (adg <= 0) return Math.max(0, currentMbw + adg * days);

  const maximumMbw = Math.max(currentMbw + 1, toFiniteNumber(maximumMbwInput) || 50);
  const growthConstant = adg / (maximumMbw - currentMbw);
  return maximumMbw - ((maximumMbw - currentMbw) * Math.exp(-growthConstant * days));
};

export const daysToTargetMbwWithTapering = (
  currentMbwInput: number,
  targetMbwInput: number,
  adgInput: number,
  maximumMbwInput = 50,
): number => {
  const currentMbw = Math.max(0, toFiniteNumber(currentMbwInput));
  const targetMbw = Math.max(0, toFiniteNumber(targetMbwInput));
  const adg = toFiniteNumber(adgInput);
  if (targetMbw <= currentMbw) return 0;
  if (adg <= 0) return Number.POSITIVE_INFINITY;

  const maximumMbw = Math.max(targetMbw * 1.15, currentMbw + 1, toFiniteNumber(maximumMbwInput) || 50);
  const growthConstant = adg / (maximumMbw - currentMbw);
  return Math.log((maximumMbw - currentMbw) / (maximumMbw - targetMbw)) / growthConstant;
};

const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const daysFromCivil = (year: number, month: number, day: number): number => {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
};

const compareDateKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const getValidTime = (date?: string | null): number | null => {
  if (!date) return null;
  if (date.length === 10 && date.charCodeAt(4) === 45 && date.charCodeAt(7) === 45) {
    const y0 = date.charCodeAt(0) - 48;
    const y1 = date.charCodeAt(1) - 48;
    const y2 = date.charCodeAt(2) - 48;
    const y3 = date.charCodeAt(3) - 48;
    const m0 = date.charCodeAt(5) - 48;
    const m1 = date.charCodeAt(6) - 48;
    const d0 = date.charCodeAt(8) - 48;
    const d1 = date.charCodeAt(9) - 48;
    if (
      (y0 | y1 | y2 | y3 | m0 | m1 | d0 | d1) >= 0 &&
      y0 <= 9 && y1 <= 9 && y2 <= 9 && y3 <= 9 &&
      m0 <= 9 && m1 <= 9 && d0 <= 9 && d1 <= 9
    ) {
      const year = y0 * 1000 + y1 * 100 + y2 * 10 + y3;
      const month = m0 * 10 + m1;
      const day = d0 * 10 + d1;
      if (year >= 100 && month >= 1 && month <= 12) {
        const maxDay = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month];
        if (day >= 1 && day <= maxDay) {
          return daysFromCivil(year, month, day) * DAY_MS;
        }
      }
    }
  }
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) ? timestamp : null;
};

const sortByDateAsc = <T extends SharedSampling>(samplings: T[]): T[] => {
  if (samplings.length <= 1) return [...samplings];
  return samplings
    .map((sampling, index) => ({ sampling, time: getValidTime(sampling.date) ?? 0, index }))
    .sort((a, b) => a.time - b.time || a.index - b.index)
    .map((item) => item.sampling);
};

export const getPondInitialPopulation = (pond: Pick<SharedPond, 'initialPopulation' | 'initialStock'>): number => {
  const initialPopulation = toFiniteNumber(pond.initialPopulation);
  if (initialPopulation > 0) return initialPopulation;
  return Math.max(0, toFiniteNumber(pond.initialStock));
};

export const getPondInitialWeight = (pond: Pick<SharedPond, 'initialWeight' | 'baselineMbw'>): number => {
  const initialWeight = toFiniteNumber(pond.initialWeight);
  if (initialWeight > 0) return initialWeight;
  const baselineMbw = toFiniteNumber(pond.baselineMbw);
  return baselineMbw > 0 ? baselineMbw : 0.5;
};

export const getSamplingMbw = (sampling?: Pick<SharedSampling, 'mbw' | 'abw'> | null): number => {
  if (!sampling) return 0;
  const mbw = toFiniteNumber(sampling.mbw);
  if (mbw > 0) return mbw;
  return Math.max(0, toFiniteNumber(sampling.abw));
};

export const isBaselineSampling = (sampling: Pick<SharedSampling, 'isBaselineEstimate' | 'source'>): boolean =>
  Boolean(sampling.isBaselineEstimate) || sampling.source === 'midcycle_onboarding';

export const selectCanonicalFeedRecord = (
  records: SharedSampling[],
): SharedSampling | undefined => {
  if (records.length === 0) return undefined;
  if (records.length === 1) return records[0];
  let best = records[0];
  let bestTime = getValidTime(best.date) ?? Number.NEGATIVE_INFINITY;
  for (let index = 1; index < records.length; index += 1) {
    const candidate = records[index];
    const candidateTime = getValidTime(candidate.date) ?? Number.NEGATIVE_INFINITY;
    if (
      candidateTime > bestTime ||
      (candidateTime === bestTime && (candidate.id ?? '').localeCompare(best.id ?? '') > 0)
    ) {
      best = candidate;
      bestTime = candidateTime;
    }
  }
  return best;
};

export const getLatestFeedResponseForDate = (
  samplings: SharedSampling[] | null | undefined,
  date: string,
  cycle?: { cycleId?: string | null; pondCycleId?: string | null },
): FeedingResponse | null => {
  for (let index = (samplings?.length || 0) - 1; index >= 0; index -= 1) {
    const sampling = samplings?.[index];
    if (!sampling || sampling.date !== date || isBaselineSampling(sampling)) continue;
    const response = sampling.feedData?.feedingResponse;
    if (!response || !FEEDING_RESPONSE_VALUES.includes(response)) continue;

    const recordCycleId = sampling.feedData?.cycleId || sampling.cycleId;
    const recordPondCycleId = sampling.feedData?.pondCycleId || sampling.pondCycleId;
    if (cycle?.cycleId && recordCycleId && cycle.cycleId !== recordCycleId) continue;
    if (cycle?.pondCycleId && recordPondCycleId && cycle.pondCycleId !== recordPondCycleId) continue;
    return response;
  }
  return null;
};

export const getMortalityPopulationDeduction = (
  record: Pick<SharedMortalityRecord, 'observationType' | 'count'>,
): number => record.observationType === 'none_observed'
  ? 0
  : Math.max(0, toFiniteNumber(record.count));

export interface PondMortalityForDate {
  totalMortality: number;
  totalMortalityWeight: number;
  observedRecovered: number;
}

export const calculatePondMortalityForDate = (
  pond: SharedPond,
  date: unknown,
  timeZone?: string,
): PondMortalityForDate => {
  const dateKey = normalizeFarmDateKey(date, timeZone);
  if (!dateKey) return { totalMortality: 0, totalMortalityWeight: 0, observedRecovered: 0 };

  const samplingsForDate = (pond.samplings || []).filter((sampling) =>
    !isBaselineSampling(sampling) && normalizeFarmDateKey(sampling.date, timeZone) === dateKey,
  );
  const recordsForDate = (pond.mortalityRecords || []).filter((record) =>
    normalizeFarmDateKey(record.date, timeZone) === dateKey,
  );

  const samplingMortality = samplingsForDate.reduce(
    (sum, sampling) => sum + Math.max(0, toFiniteNumber(sampling.mortality)),
    0,
  );
  const samplingMortalityWeight = samplingsForDate.reduce(
    (sum, sampling) => sum + (Math.max(0, toFiniteNumber(sampling.mortality)) * getSamplingMbw(sampling)) / 1000,
    0,
  );
  const recordedMortality = recordsForDate.reduce(
    (sum, record) => sum + getMortalityPopulationDeduction(record),
    0,
  );
  const recordedMortalityWeight = recordsForDate.reduce((sum, record) => {
    const count = getMortalityPopulationDeduction(record);
    return sum + (count * Math.max(0, toFiniteNumber(record.mbwAtRecord))) / 1000;
  }, 0);
  const observedRecovered = recordsForDate
    .filter((record) => record.observationType === 'observed_recovered')
    .reduce((sum, record) => sum + Math.max(0, toFiniteNumber(record.count)), 0);

  return {
    totalMortality: samplingMortality + recordedMortality,
    totalMortalityWeight: samplingMortalityWeight + recordedMortalityWeight,
    observedRecovered,
  };
};

export const getSamplingFeedAmount = (sampling: Pick<SharedSampling, 'feed' | 'feedData'>): number => {
  const samplingFeed = toFiniteNumber(sampling.feed);
  if (samplingFeed > 0) return samplingFeed;
  return toFiniteNumber(sampling.feedData?.totalDailyFeed);
};

const getFeedManagementAmount = (sampling: SharedSampling): number => sampling.feedData
  ? Math.max(0, toFiniteNumber(sampling.feedData.totalDailyFeed))
  : getSamplingFeedAmount(sampling);

const FR_TABLE: readonly { mbw: number; fr: number | null }[] = [
  { mbw: 0.01, fr: null },
  { mbw: 0.65, fr: null },
  { mbw: 1.65, fr: 6.5 },
  { mbw: 3, fr: 6.5 },
  { mbw: 5, fr: 5.5 },
  { mbw: 7.5, fr: 4.2 },
  { mbw: 10.5, fr: 3.6 },
  { mbw: 14, fr: 3.3 },
  { mbw: 17.5, fr: 3.1 },
  { mbw: 21, fr: 2.9 },
  { mbw: 25, fr: 2.7 },
  { mbw: 29, fr: 2.5 },
  { mbw: 33, fr: 2.3 },
];

export const getFeedRateFromMbw = (mbwInput: number): number | null => {
  const mbw = toFiniteNumber(mbwInput);

  if (mbw <= 0) return null;
  if (mbw > 33) return 2.1;

  for (let index = 0; index < FR_TABLE.length - 1; index += 1) {
    const current = FR_TABLE[index];
    const next = FR_TABLE[index + 1];
    if (current.fr === null) continue;
    if (mbw <= current.mbw) return current.fr;
    if (mbw >= current.mbw && mbw <= next.mbw && next.fr !== null) {
      const ratio = (mbw - current.mbw) / (next.mbw - current.mbw);
      return current.fr + ratio * (next.fr - current.fr);
    }
  }

  return FR_TABLE[FR_TABLE.length - 1].fr;
};

export const getFRFromMBW = getFeedRateFromMbw;

export const calculatePopulationFromSampling = (sampling: SharedSampling): number => {
  const mbw = getSamplingMbw(sampling);
  const feedAmount = getSamplingFeedAmount(sampling);
  const frPercentage = getFeedRateFromMbw(mbw);

  if (feedAmount <= 0 || mbw <= 0 || !frPercentage) return 0;
  return Math.round(((feedAmount / frPercentage) / mbw) * 100000);
};

export const getPondCurrentDoc = (
  pond: Pick<SharedPond, 'docStart' | 'baselineDate' | 'baselineDoc' | 'finalHarvestDates'>,
  timeZone?: string,
  now: Date | string = new Date(),
): number => {
  const currentDate = typeof now === 'string'
    ? normalizeFarmDateKey(now, timeZone) || getFarmDateKey(new Date(), timeZone)
    : getFarmOperationalDateKey(now, timeZone);
  const finalHarvestDate = (pond.finalHarvestDates || []).map(date => normalizeFarmDateKey(date, timeZone)).filter((date): date is string => Boolean(date)).sort().at(-1);
  const today = finalHarvestDate && finalHarvestDate < currentDate ? finalHarvestDate : currentDate;
  const docStartDate = normalizeFarmDateKey(pond.docStart, timeZone);
  const docFromStart = docStartDate === null ? 0 : differenceInFarmCalendarDays(today, docStartDate);
  const baselineDoc = toFiniteNumber(pond.baselineDoc);
  const baselineDate = normalizeFarmDateKey(pond.baselineDate, timeZone);

  if (baselineDoc > 0 && baselineDate !== null) {
    const daysSinceBaseline = differenceInFarmCalendarDays(today, baselineDate);
    return Math.max(0, Math.floor(baselineDoc + Math.max(0, daysSinceBaseline)));
  }

  return Math.max(0, Number.isFinite(docFromStart) ? docFromStart : 0);
};

export const getPondBaselineFeed = (pond: Pick<SharedPond, 'baselineCumulativeFeed' | 'samplings'>): number => {
  const pondLevelFeed = toFiniteNumber(pond.baselineCumulativeFeed);
  if (pondLevelFeed > 0) return pondLevelFeed;

  return (pond.samplings || [])
    .filter(isBaselineSampling)
    .reduce(
      (maxFeed, sampling) =>
        Math.max(maxFeed, toFiniteNumber(sampling.cumulativeFeedToDate) || getSamplingFeedAmount(sampling)),
      0,
    );
};

export const getPondOperationalFeed = (
  pond: Pick<SharedPond, 'baselineCumulativeFeed' | 'baselineDate' | 'samplings'>,
): number => {
  const baselineDate = getPondBaselineFeed(pond) > 0
    ? normalizeFarmDateKey(pond.baselineDate)
    : null;
  const samplings = pond.samplings || [];
  const feedByDate = new Map<string, SharedSampling[]>();
  let undatedFeedTotal = 0;
  let samplingFeed = 0;
  let hasAnyFeedData = false;

  for (let index = 0; index < samplings.length; index += 1) {
    const sampling = samplings[index];
    if (isBaselineSampling(sampling)) continue;
    const dateKey = normalizeFarmDateKey(sampling.date);
    if (baselineDate && dateKey !== null && dateKey <= baselineDate) continue;

    if (sampling.feedData) {
      hasAnyFeedData = true;
      if (dateKey) {
        const list = feedByDate.get(dateKey);
        if (list) list.push(sampling);
        else feedByDate.set(dateKey, [sampling]);
      } else {
        undatedFeedTotal += getFeedManagementAmount(sampling);
      }
    }
    if (!hasAnyFeedData) {
      const feed = toFiniteNumber(sampling.feed);
      if (getSamplingMbw(sampling) > 0 || toFiniteNumber(sampling.mortality) > 0 || feed > 0) {
        samplingFeed += feed;
      }
    }
  }

  if (!hasAnyFeedData) return samplingFeed;

  let feedManagementFeed = undatedFeedTotal;
  feedByDate.forEach((records) => {
    const canonical = selectCanonicalFeedRecord(records);
    if (canonical) {
      feedManagementFeed += getFeedManagementAmount(canonical);
    }
  });
  return feedManagementFeed;
};

export const getPondTotalFeedConsumed = (
  pond: Pick<SharedPond, 'baselineCumulativeFeed' | 'baselineDate' | 'samplings'>,
): number =>
  getPondBaselineFeed(pond) + getPondOperationalFeed(pond);

export const getPondBaselinePopulation = (
  pond: Pick<
    SharedPond,
    'initialPopulation' | 'initialStock' | 'baselineEstimatedPopulation' | 'baselineSurvivalRate' | 'samplings'
  >,
): number | null => {
  const initialPopulation = getPondInitialPopulation(pond);
  const estimatedPopulation = toFiniteNumber(pond.baselineEstimatedPopulation);
  if (estimatedPopulation > 0) return estimatedPopulation;

  const survivalRate = toFiniteNumber(pond.baselineSurvivalRate);
  if (survivalRate > 0 && initialPopulation > 0) return Math.round((initialPopulation * survivalRate) / 100);

  const baselineSampling = (pond.samplings || []).find(isBaselineSampling);
  const samplingPopulation = toFiniteNumber(baselineSampling?.estimatedPopulation);
  if (samplingPopulation > 0) return samplingPopulation;

  const samplingSurvival = toFiniteNumber(baselineSampling?.estimatedSurvivalRate);
  if (samplingSurvival > 0 && initialPopulation > 0) return Math.round((initialPopulation * samplingSurvival) / 100);

  return null;
};

export const getLatestValidMbwSampling = (pond: Pick<SharedPond, 'samplings'>): SharedSampling | undefined =>
  sortByDateAsc(pond.samplings || [])
    .reverse()
    .find((sampling) => getSamplingMbw(sampling) > 0);

export const getLatestGrowthSampling = (pond: Pick<SharedPond, 'samplings'>): SharedSampling | undefined =>
  sortByDateAsc(pond.samplings || [])
    .reverse()
    .find((sampling) => !isBaselineSampling(sampling) && getSamplingMbw(sampling) > 0);

type GrowthPond = Pick<SharedPond, 'docStart' | 'initialWeight' | 'baselineDate' | 'baselineMbw' | 'samplings'>;
type DatedGrowthSampling = { sampling: SharedSampling; date: string; time: number; index: number };

const precomputedGrowthTimelines = new WeakMap<GrowthPond, DatedGrowthSampling[]>();

const datedGrowthSamplings = (pond: GrowthPond, timeZone?: string): DatedGrowthSampling[] => {
  const precomputed = precomputedGrowthTimelines.get(pond);
  if (precomputed) return precomputed;
  const samplings = pond.samplings || [];
  const dated: DatedGrowthSampling[] = [];
  for (let index = 0; index < samplings.length; index += 1) {
    const sampling = samplings[index];
    const date = normalizeFarmDateKey(sampling.date, timeZone);
    if (date && getSamplingMbw(sampling) > 0) {
      dated.push({ sampling, date, time: getValidTime(sampling.date) ?? 0, index });
    }
  }
  dated.sort((a, b) => compareDateKey(a.date, b.date) || a.time - b.time || a.index - b.index);
  return dated;
};

/** Measured interval ADG for one sampling; daily feed/water logs are not growth samples. */
const calculateSamplingAdgFromTimeline = (
  pond: GrowthPond,
  sampling: SharedSampling,
  timeZone?: string,
  timeline?: ReturnType<typeof datedGrowthSamplings>,
): number | null => {
  const currentDate = normalizeFarmDateKey(sampling.date, timeZone);
  const currentWeight = getSamplingMbw(sampling);
  if (!currentDate || currentWeight <= 0 || isBaselineSampling(sampling)) return null;

  // Use the previous distinct farm date, never another record on the same day.
  const earlier = (timeline ?? datedGrowthSamplings(pond, timeZone)).filter(item => item.date < currentDate).reverse();
  const previous = earlier.find(item => !isBaselineSampling(item.sampling)) || earlier.find(item => isBaselineSampling(item.sampling));
  return growthIntervalAdg(pond, currentDate, currentWeight, previous, timeZone);
};

const growthIntervalAdg = (
  pond: GrowthPond,
  currentDate: string,
  currentWeight: number,
  previous: DatedGrowthSampling | undefined,
  timeZone?: string,
): number | null => {
  const baselineDate = normalizeFarmDateKey(pond.baselineDate, timeZone);
  const useBaseline = !previous && baselineDate && baselineDate < currentDate && toFiniteNumber(pond.baselineMbw) > 0;
  const previousDate = previous?.date || (useBaseline ? baselineDate : normalizeFarmDateKey(pond.docStart, timeZone));
  const previousWeight = previous ? getSamplingMbw(previous.sampling)
    : useBaseline ? toFiniteNumber(pond.baselineMbw) : Math.max(0, toFiniteNumber(pond.initialWeight)) || 0.5;
  if (!previousDate) return null;
  const daysDiff = differenceInFarmCalendarDays(currentDate, previousDate);
  if (daysDiff <= 0) return null;
  return (currentWeight - previousWeight) / daysDiff;
};

export const calculateSamplingAdg = (
  pond: GrowthPond,
  sampling: SharedSampling,
  timeZone?: string,
): number | null => calculateSamplingAdgFromTimeline(pond, sampling, timeZone);

/** Average measured intervals using one timeline, including every same-day observation. */
export const calculateAverageSamplingAdg = (pond: GrowthPond, timeZone?: string): number => {
  const timeline = datedGrowthSamplings(pond, timeZone);
  const intervals: (number | null)[] = [];
  let measured: DatedGrowthSampling | undefined;
  let baseline: DatedGrowthSampling | undefined;
  let earlier = 0;
  for (const current of timeline) {
    if (isBaselineSampling(current.sampling)) continue;
    // Advance only through completed farm days. Measurements always outrank estimates.
    while (timeline[earlier].date < current.date) {
      const item = timeline[earlier++];
      if (isBaselineSampling(item.sampling)) baseline = item;
      else measured = item;
    }
    intervals[current.index] = growthIntervalAdg(
      pond, current.date, getSamplingMbw(current.sampling), measured ?? baseline, timeZone,
    );
  }

  // Sum in saved order so floating-point rounding matches the per-sampling calculation.
  let sum = 0;
  let count = 0;
  for (const interval of intervals) {
    if (interval == null) continue;
    sum += interval;
    count++;
  }
  return count ? sum / count : 0;
};

/** Current ADG is the latest measured interval, not an average or smoothed trend. */
export const calculateAdg = (pond: GrowthPond, timeZone?: string): number => {
  const timeline = datedGrowthSamplings(pond, timeZone);
  const current = [...timeline].reverse().find(item => !isBaselineSampling(item.sampling));
  return current ? calculateSamplingAdgFromTimeline(pond, current.sampling, timeZone, timeline) ?? 0 : 0;
};

/** Measured interval ADG or null if no valid growth interval is recorded. */
export const getPondAdgOrNull = (pond: GrowthPond, timeZone?: string): number | null => {
  const timeline = datedGrowthSamplings(pond, timeZone);
  const current = [...timeline].reverse().find(item => !isBaselineSampling(item.sampling));
  return current ? calculateSamplingAdgFromTimeline(pond, current.sampling, timeZone, timeline) : null;
};

/** Separate forecast trend; never display this as a sampling's measured ADG. */
export const calculateSmoothedAdg = (pond: GrowthPond, timeZone?: string): number => {
  const daily = new Map(datedGrowthSamplings(pond, timeZone)
    .filter(item => !isBaselineSampling(item.sampling)).map(item => [item.date, item]));
  const recent = [...daily.values()].slice(-5);
  const intervals = recent.slice(1).map((current, i) =>
    (getSamplingMbw(current.sampling) - getSamplingMbw(recent[i].sampling))
      / differenceInFarmCalendarDays(current.date, recent[i].date));
  return intervals.length ? median(intervals) : calculateAdg(pond, timeZone);
};

interface MortalityModel {
  expectedDailyRate: number;
  lowSurvivalDailyRate: number;
  highSurvivalDailyRate: number;
  calibrated: boolean;
}

const getDefaultDailyMortalityRate = (
  doc: number,
  band: 'expected' | 'low_survival' | 'high_survival',
): number => {
  if (band === 'low_survival') return doc <= 10 ? 0.008 : doc <= 30 ? 0.005 : 0.0025;
  if (band === 'high_survival') return doc <= 10 ? 0.0015 : doc <= 30 ? 0.001 : 0.0005;
  return doc <= 10 ? 0.004 : doc <= 30 ? 0.003 : 0.0015;
};

const getMortalityModel = (pond: SharedPond, currentDoc: number): MortalityModel => {
  const completedCycles = toFiniteNumber(pond.historicalBenchmark?.completedCycleCount);
  const historicalSurvival = toFiniteNumber(pond.historicalBenchmark?.averageSurvivalRate);
  const historicalDoc = toFiniteNumber(pond.historicalBenchmark?.averageCycleDoc) || 120;

  if (completedCycles >= 3 && historicalSurvival >= 50 && historicalSurvival < 100 && historicalDoc > 0) {
    const expectedDailyRate = clamp(1 - Math.pow(historicalSurvival / 100, 1 / historicalDoc), 0.0001, 0.01);
    const uncertainty = Math.max(0.00075, expectedDailyRate * 0.35);
    return {
      expectedDailyRate,
      lowSurvivalDailyRate: clamp(expectedDailyRate + uncertainty, 0.0002, 0.015),
      highSurvivalDailyRate: clamp(expectedDailyRate - uncertainty, 0.0001, 0.01),
      calibrated: true,
    };
  }

  return {
    expectedDailyRate: getDefaultDailyMortalityRate(currentDoc, 'expected'),
    lowSurvivalDailyRate: getDefaultDailyMortalityRate(currentDoc, 'low_survival'),
    highSurvivalDailyRate: getDefaultDailyMortalityRate(currentDoc, 'high_survival'),
    calibrated: false,
  };
};

const calculateSurvivalRetention = (
  model: MortalityModel,
  startDoc: number,
  days: number,
  band: 'expected' | 'low_survival' | 'high_survival',
): number => {
  if (model.calibrated) {
    const rate = band === 'expected'
      ? model.expectedDailyRate
      : band === 'low_survival'
        ? model.lowSurvivalDailyRate
        : model.highSurvivalDailyRate;
    return Math.pow(1 - rate, days);
  }

  let retention = 1;
  for (let day = 1; day <= days; day += 1) {
    retention *= 1 - getDefaultDailyMortalityRate(startDoc + day, band);
  }
  return retention;
};

export const calculateExpectedSurvivalRetention = (
  pond: Pick<SharedPond, 'historicalBenchmark'>,
  startDocInput: number,
  daysInput: number,
): number => {
  const startDoc = Math.max(0, Math.floor(toFiniteNumber(startDocInput)));
  const days = Math.max(0, Math.floor(toFiniteNumber(daysInput)));
  return calculateSurvivalRetention(getMortalityModel(pond, startDoc), startDoc, days, 'expected');
};

interface RecentFeedCrossCheck {
  biomassKg: number | null;
  population: number | null;
  days: number;
  excludedAtypicalDays: number;
}

export interface DailyFrEstimateResult {
  dateKey: string;
  frBiomassKg: number;
  normalBiomassKg: number;
  feedKg: number;
  feedRatePercent: number;
  mbw: number;
}

export interface ConsecutiveFrQualification {
  acceptedBiomass: number;
  dailyEstimates: DailyFrEstimateResult[];
}

interface IndexedSampling {
  sampling: SharedSampling;
  dateKey: string | null;
  time: number | null;
  isBase: boolean;
  mbw: number;
  mort: number;
  feed: number;
  hasFeedData: boolean;
  valid: boolean;
  index: number;
}

interface IndexedMortality {
  record: SharedMortalityRecord;
  dateKey: string;
  time: number | null;
  deduction: number;
  mbwAtRecord: number;
}

interface IndexedPondContext {
  pond: SharedPond;
  indexedSamplings: IndexedSampling[];
  validSamplings: IndexedSampling[];
  indexedMorts: IndexedMortality[];
  initialPopulation: number;
  initialWeight: number;
  docStartDateKey: string | null;
  baselineDateKey: string | null;
  baselineTime: number;
  baselineDoc: number;
  maxFinalHarvestDate: string | null;
  postHarvestDateKey: string | null;
  totalHarvestedPopulation: number;
  totalHarvestedBiomass: number;
  postHarvestPopulationValue: SharedPond['postHarvestRemainingPopulation'];
  postHarvestBiomass: SharedPond['postHarvestRemainingBiomass'];
  referenceSamplingId: string;
  referenceSamplingDate: string;
  referenceMbw: number;
}

const selectCanonicalIndexedFeedRecord = (
  records: IndexedSampling[],
): SharedSampling | undefined => {
  if (records.length === 0) return undefined;
  if (records.length === 1) return records[0].sampling;
  let best = records[0];
  let bestTime = best.time ?? Number.NEGATIVE_INFINITY;
  for (let index = 1; index < records.length; index += 1) {
    const candidate = records[index];
    const candidateTime = candidate.time ?? Number.NEGATIVE_INFINITY;
    if (
      candidateTime > bestTime ||
      (candidateTime === bestTime && (candidate.sampling.id ?? '').localeCompare(best.sampling.id ?? '') > 0)
    ) {
      best = candidate;
      bestTime = candidateTime;
    }
  }
  return best.sampling;
};

const buildIndexedPondContext = (
  pond: SharedPond,
  maxDateKey: string | null,
  timeZone?: string,
): IndexedPondContext => {
  const rawSamplings = pond.samplings || [];
  const indexedSamplings: IndexedSampling[] = [];
  const validSamplings: IndexedSampling[] = [];

  for (let index = 0; index < rawSamplings.length; index += 1) {
    const sampling = rawSamplings[index];
    const dateKey = normalizeFarmDateKey(sampling.date, timeZone);
    const isBase = isBaselineSampling(sampling);
    if (maxDateKey !== null) {
      if (dateKey === null ? !isBase : dateKey > maxDateKey) continue;
    }
    const mbw = getSamplingMbw(sampling);
    const mort = toFiniteNumber(sampling.mortality);
    const feed = toFiniteNumber(sampling.feed);
    const hasFeedData = Boolean(sampling.feedData);
    const valid = mbw > 0 || mort > 0 || feed > 0 || hasFeedData || isBase;
    const item: IndexedSampling = {
      sampling,
      dateKey,
      time: getValidTime(sampling.date),
      isBase,
      mbw,
      mort,
      feed,
      hasFeedData,
      valid,
      index,
    };
    indexedSamplings.push(item);
    if (valid) validSamplings.push(item);
  }

  validSamplings.sort((a, b) => (a.time ?? 0) - (b.time ?? 0) || a.index - b.index);

  const rawMorts = pond.mortalityRecords || [];
  const indexedMorts: IndexedMortality[] = [];
  for (let index = 0; index < rawMorts.length; index += 1) {
    const record = rawMorts[index];
    const dateKey = normalizeFarmDateKey(record.date, timeZone);
    if (dateKey === null || (maxDateKey !== null && dateKey > maxDateKey)) continue;
    indexedMorts.push({
      record,
      dateKey,
      time: getValidTime(record.date),
      deduction: getMortalityPopulationDeduction(record),
      mbwAtRecord: Math.max(0, toFiniteNumber(record.mbwAtRecord)),
    });
  }

  let maxFinalHarvestDate: string | null = null;
  const finalDates = pond.finalHarvestDates || [];
  for (let index = 0; index < finalDates.length; index += 1) {
    const dk = normalizeFarmDateKey(finalDates[index], timeZone);
    if (dk && (!maxFinalHarvestDate || dk > maxFinalHarvestDate)) {
      maxFinalHarvestDate = dk;
    }
  }

  const rawPostHarvestDateKey = normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
  const clearedFutureHarvest = Boolean(
    maxDateKey !== null && rawPostHarvestDateKey && rawPostHarvestDateKey > maxDateKey,
  );

  return {
    pond,
    indexedSamplings,
    validSamplings,
    indexedMorts,
    initialPopulation: getPondInitialPopulation(pond),
    initialWeight: getPondInitialWeight(pond),
    docStartDateKey: normalizeFarmDateKey(pond.docStart, timeZone),
    baselineDateKey: normalizeFarmDateKey(pond.baselineDate, timeZone),
    baselineTime: getValidTime(pond.baselineDate) ?? 0,
    baselineDoc: toFiniteNumber(pond.baselineDoc),
    maxFinalHarvestDate,
    postHarvestDateKey: clearedFutureHarvest ? null : rawPostHarvestDateKey,
    totalHarvestedPopulation: clearedFutureHarvest ? 0 : Math.max(0, toFiniteNumber(pond.totalHarvestedPopulation)),
    totalHarvestedBiomass: clearedFutureHarvest ? 0 : toFiniteNumber(pond.totalHarvestedBiomass),
    postHarvestPopulationValue: clearedFutureHarvest ? null : pond.postHarvestRemainingPopulation,
    postHarvestBiomass: clearedFutureHarvest ? null : pond.postHarvestRemainingBiomass,
    referenceSamplingId: clearedFutureHarvest ? '' : (pond.postHarvestReferenceSamplingId || ''),
    referenceSamplingDate: clearedFutureHarvest ? '' : (pond.postHarvestReferenceSamplingDate || ''),
    referenceMbw: clearedFutureHarvest ? 0 : toFiniteNumber(pond.postHarvestReferenceMbw),
  };
};

const docAtDateKey = (ctx: IndexedPondContext, targetDateKey: string): number => {
  const today = ctx.maxFinalHarvestDate && ctx.maxFinalHarvestDate < targetDateKey
    ? ctx.maxFinalHarvestDate
    : targetDateKey;
  if (ctx.baselineDoc > 0 && ctx.baselineDateKey !== null) {
    const daysSinceBaseline = differenceInFarmCalendarDays(today, ctx.baselineDateKey);
    return Math.max(0, Math.floor(ctx.baselineDoc + Math.max(0, daysSinceBaseline)));
  }
  const docFromStart = ctx.docStartDateKey === null
    ? 0
    : differenceInFarmCalendarDays(today, ctx.docStartDateKey);
  return Math.max(0, Number.isFinite(docFromStart) ? docFromStart : 0);
};

const resolveBaselinePopulationForDatedSamplings = (
  ctx: IndexedPondContext,
  maxDateKey: string,
): number | null => {
  const estimatedPopulation = toFiniteNumber(ctx.pond.baselineEstimatedPopulation);
  if (estimatedPopulation > 0) return estimatedPopulation;

  const survivalRate = toFiniteNumber(ctx.pond.baselineSurvivalRate);
  if (survivalRate > 0 && ctx.initialPopulation > 0) {
    return Math.round((ctx.initialPopulation * survivalRate) / 100);
  }

  for (let index = 0; index < ctx.indexedSamplings.length; index += 1) {
    const item = ctx.indexedSamplings[index];
    if (!item.isBase || item.dateKey === null || item.dateKey > maxDateKey) continue;
    const samplingPopulation = toFiniteNumber(item.sampling.estimatedPopulation);
    if (samplingPopulation > 0) return samplingPopulation;
    const samplingSurvival = toFiniteNumber(item.sampling.estimatedSurvivalRate);
    if (samplingSurvival > 0 && ctx.initialPopulation > 0) {
      return Math.round((ctx.initialPopulation * samplingSurvival) / 100);
    }
    return null;
  }
  return null;
};

const computeNormalBiomassAsOf = (
  ctx: IndexedPondContext,
  dateKey: string,
  timeZone?: string,
): number => {
  const futureHarvest = ctx.postHarvestDateKey !== null && ctx.postHarvestDateKey > dateKey;
  const postHarvestDateKey = futureHarvest ? null : ctx.postHarvestDateKey;
  const totalHarvestedPopulation = futureHarvest ? 0 : ctx.totalHarvestedPopulation;
  const postHarvestPopulationValue = futureHarvest ? null : ctx.postHarvestPopulationValue;
  const postHarvestBiomass = futureHarvest ? null : ctx.postHarvestBiomass;
  const hasPostHarvestPopulationAnchor = postHarvestDateKey !== null
    && postHarvestDateKey <= dateKey
    && postHarvestPopulationValue !== undefined
    && postHarvestPopulationValue !== null;
  const postHarvestPopulation = Math.max(0, toFiniteNumber(postHarvestPopulationValue));

  let samplingMortality = 0;
  let postBaselineSamplingMortality = 0;
  let postHarvestSamplingMortality = 0;
  let latestValidMbwItem: IndexedSampling | undefined;

  // Match evaluateDailyFeedRateBiomass: samplingsToDate keeps only dateKey !== null && dateKey <= dateKey.
  for (let index = 0; index < ctx.validSamplings.length; index += 1) {
    const item = ctx.validSamplings[index];
    if (item.dateKey === null || item.dateKey > dateKey) continue;
    if (item.mbw > 0) latestValidMbwItem = item;
    if (item.isBase) continue;
    samplingMortality += item.mort;
    if (!ctx.baselineTime || (item.time ?? 0) >= ctx.baselineTime) {
      postBaselineSamplingMortality += item.mort;
    }
    if (hasPostHarvestPopulationAnchor && item.dateKey > postHarvestDateKey) {
      postHarvestSamplingMortality += item.mort;
    }
  }

  let dailyMortality = 0;
  let postBaselineDailyMortality = 0;
  let postHarvestDailyMortality = 0;
  for (let index = 0; index < ctx.indexedMorts.length; index += 1) {
    const item = ctx.indexedMorts[index];
    if (item.dateKey > dateKey) continue;
    dailyMortality += item.deduction;
    if (!ctx.baselineTime || (item.time ?? 0) >= ctx.baselineTime) {
      postBaselineDailyMortality += item.deduction;
    }
    if (hasPostHarvestPopulationAnchor && item.dateKey > postHarvestDateKey) {
      postHarvestDailyMortality += item.deduction;
    }
  }

  const baselinePopulation = resolveBaselinePopulationForDatedSamplings(ctx, dateKey);
  let recordBasedPopulation = baselinePopulation !== null
    ? Math.max(0, baselinePopulation - (postBaselineSamplingMortality + postBaselineDailyMortality))
    : Math.max(0, ctx.initialPopulation - (samplingMortality + dailyMortality));
  recordBasedPopulation = Math.max(0, recordBasedPopulation - totalHarvestedPopulation);

  if (hasPostHarvestPopulationAnchor) {
    recordBasedPopulation = Math.min(
      recordBasedPopulation,
      Math.max(0, postHarvestPopulation - postHarvestSamplingMortality - postHarvestDailyMortality),
    );
  }

  const latestMbw = (latestValidMbwItem?.mbw) || toFiniteNumber(ctx.pond.baselineMbw) || ctx.initialWeight;
  const noonUtcMs = getValidTime(dateKey);
  const nowAtDate = noonUtcMs !== null ? new Date(noonUtcMs + 12 * 60 * 60 * 1000) : new Date(`${dateKey}T12:00:00Z`);
  const currentDoc = docAtDateKey(ctx, getFarmOperationalDateKey(nowAtDate, timeZone));
  const hasAgeAnchor = Boolean(ctx.docStartDateKey);

  let modelDays = currentDoc;
  let modelPopulation = ctx.initialPopulation;
  let modelStartDoc = 0;
  const posBaselineDoc = Math.max(0, ctx.baselineDoc);
  if (baselinePopulation !== null && ctx.baselineDateKey) {
    modelPopulation = baselinePopulation;
    modelDays = Math.max(0, differenceInFarmCalendarDays(dateKey, ctx.baselineDateKey));
    modelStartDoc = Math.max(0, posBaselineDoc || currentDoc - modelDays);
  } else if (baselinePopulation !== null && posBaselineDoc > 0 && currentDoc >= posBaselineDoc) {
    modelPopulation = baselinePopulation;
    modelDays = currentDoc - posBaselineDoc;
    modelStartDoc = posBaselineDoc;
  }
  if (hasPostHarvestPopulationAnchor) {
    const postHarvestDoc = docAtDateKey(ctx, postHarvestDateKey);
    modelPopulation = postHarvestPopulation;
    modelDays = Math.max(0, currentDoc - postHarvestDoc);
    modelStartDoc = postHarvestDoc;
  }

  const mortalityModel = getMortalityModel(ctx.pond, currentDoc);
  const harvestDeductionFromModel = hasPostHarvestPopulationAnchor ? 0 : totalHarvestedPopulation;

  let biologicalPopulation: number | null = null;
  if (hasAgeAnchor && modelPopulation > 0 && modelDays > 0) {
    biologicalPopulation = Math.min(
      recordBasedPopulation,
      Math.max(
        0,
        (modelPopulation * calculateSurvivalRetention(mortalityModel, modelStartDoc, modelDays, 'expected'))
          - harvestDeductionFromModel,
      ),
    );
  }

  const currentPopulation = Math.round(Math.max(0, biologicalPopulation ?? recordBasedPopulation));
  const referenceSamplingId = futureHarvest ? '' : ctx.referenceSamplingId;
  const referenceSamplingDate = futureHarvest ? '' : ctx.referenceSamplingDate;
  const referenceMbw = futureHarvest ? 0 : ctx.referenceMbw;
  const latestSamplingId = latestValidMbwItem?.sampling.id || '';
  const latestSamplingDate = latestValidMbwItem?.sampling.date || '';
  const hasPostHarvestBiomass = postHarvestBiomass !== undefined && postHarvestBiomass !== null;
  const sameReferenceSampling = referenceSamplingId
    ? latestSamplingId === referenceSamplingId
    : latestSamplingDate === referenceSamplingDate;
  const referenceMbwUnchanged = referenceMbw <= 0 || Math.abs(latestMbw - referenceMbw) < 0.0001;
  const canUsePostHarvestBiomass = hasPostHarvestBiomass && sameReferenceSampling && referenceMbwUnchanged;

  if (canUsePostHarvestBiomass) {
    const populationRemovedAfterBaseline = Math.max(0, postHarvestPopulation - currentPopulation);
    return Math.max(0, toFiniteNumber(postHarvestBiomass) - ((populationRemovedAfterBaseline * latestMbw) / 1000));
  }
  return Math.max(0, (currentPopulation * latestMbw) / 1000);
};

const evaluateDailyFrFromContext = (
  ctx: IndexedPondContext,
  dateKey: string,
  timeZone: string | undefined,
  feedRecordsOnDate: IndexedSampling[],
  sortedNonBaselineMbw: IndexedSampling[],
): DailyFrEstimateResult | null => {
  if (feedRecordsOnDate.length === 0) return null;

  let latestMbwItem: IndexedSampling | undefined;
  for (let index = sortedNonBaselineMbw.length - 1; index >= 0; index -= 1) {
    const item = sortedNonBaselineMbw[index];
    if (item.dateKey !== null && item.dateKey <= dateKey) {
      latestMbwItem = item;
      break;
    }
  }
  if (!latestMbwItem || latestMbwItem.mbw <= 0) return null;

  const mbw = latestMbwItem.mbw;
  const feedRatePercent = getFeedRateFromMbw(mbw);
  if (!feedRatePercent || feedRatePercent <= 0) return null;

  const uniqueFeedRecords: IndexedSampling[] = [];
  const seenIds = new Set<string>();
  const activeCycleId = ctx.pond.cycleId;
  const activePondCycleId = ctx.pond.pondCycleId;

  for (let index = 0; index < feedRecordsOnDate.length; index += 1) {
    const item = feedRecordsOnDate[index];
    const sampling = item.sampling;
    if (sampling.id) {
      if (seenIds.has(sampling.id)) continue;
      seenIds.add(sampling.id);
    }
    const rCycleId = sampling.feedData?.cycleId || sampling.cycleId;
    const rPondCycleId = sampling.feedData?.pondCycleId || sampling.pondCycleId;
    if (activeCycleId && rCycleId && activeCycleId !== rCycleId) return null;
    if (activePondCycleId && rPondCycleId && activePondCycleId !== rPondCycleId) return null;
    uniqueFeedRecords.push(item);
  }

  const canonicalRecord = selectCanonicalIndexedFeedRecord(uniqueFeedRecords);
  if (!canonicalRecord || !canonicalRecord.feedData) return null;

  const resp = canonicalRecord.feedData.feedingResponse;
  if (resp === 'weak' || resp === 'strong') return null;

  const dailyFeedTotal = Math.max(0, toFiniteNumber(canonicalRecord.feedData.totalDailyFeed));
  if (dailyFeedTotal <= 0) return null;

  const frBiomassKg = dailyFeedTotal / (feedRatePercent / 100);
  const normalBiomassKg = computeNormalBiomassAsOf(ctx, dateKey, timeZone);
  if (normalBiomassKg <= 0) return null;

  const diffRatio = Math.abs(frBiomassKg - normalBiomassKg) / normalBiomassKg;
  if (diffRatio > 0.10 + 1e-9) return null;

  return {
    dateKey,
    frBiomassKg,
    normalBiomassKg,
    feedKg: dailyFeedTotal,
    feedRatePercent,
    mbw,
  };
};

const getConsecutiveFrFromContext = (
  ctx: IndexedPondContext,
  currentDateKey: string,
  timeZone?: string,
): ConsecutiveFrQualification | null => {
  const harvestEligible = ctx.postHarvestDateKey !== null && ctx.postHarvestDateKey <= currentDateKey;
  const hasHarvestAggregate = ctx.totalHarvestedPopulation > 0 || ctx.totalHarvestedBiomass > 0;
  if (hasHarvestAggregate && !harvestEligible) {
    return null;
  }

  let latestKnownHarvestOrBaselineDate: string | null = harvestEligible ? ctx.postHarvestDateKey : null;
  if (
    ctx.baselineDateKey !== null &&
    (!latestKnownHarvestOrBaselineDate || ctx.baselineDateKey > latestKnownHarvestOrBaselineDate)
  ) {
    latestKnownHarvestOrBaselineDate = ctx.baselineDateKey;
  }

  const windowStartDateKey = shiftDateKey(currentDateKey, -4);
  if (latestKnownHarvestOrBaselineDate && windowStartDateKey <= latestKnownHarvestOrBaselineDate) {
    return null;
  }

  const feedByDay = new Map<string, IndexedSampling[]>();
  for (let index = 0; index < ctx.indexedSamplings.length; index += 1) {
    const item = ctx.indexedSamplings[index];
    if (
      !item.isBase &&
      item.hasFeedData &&
      item.dateKey !== null &&
      item.dateKey >= windowStartDateKey &&
      item.dateKey <= currentDateKey
    ) {
      const list = feedByDay.get(item.dateKey);
      if (list) list.push(item);
      else feedByDay.set(item.dateKey, [item]);
    }
  }
  if (feedByDay.size < 5) return null;

  const sortedNonBaselineMbw: IndexedSampling[] = [];
  for (let index = 0; index < ctx.indexedSamplings.length; index += 1) {
    const item = ctx.indexedSamplings[index];
    if (!item.isBase && item.mbw > 0 && item.dateKey !== null) {
      sortedNonBaselineMbw.push(item);
    }
  }
  if (sortedNonBaselineMbw.length === 0) return null;
  sortedNonBaselineMbw.sort(
    (a, b) => compareDateKey(a.dateKey!, b.dateKey!) || (a.time ?? 0) - (b.time ?? 0) || a.index - b.index,
  );

  const dailyEstimates: DailyFrEstimateResult[] = [];
  for (let offset = 4; offset >= 0; offset -= 1) {
    const dateKey = shiftDateKey(currentDateKey, -offset);
    const feedRecords = feedByDay.get(dateKey);
    if (!feedRecords) return null;
    const result = evaluateDailyFrFromContext(ctx, dateKey, timeZone, feedRecords, sortedNonBaselineMbw);
    if (!result) return null;
    dailyEstimates.push(result);
  }

  const sumFrBiomass = dailyEstimates.reduce((sum, item) => sum + item.frBiomassKg, 0);
  const acceptedBiomass = sumFrBiomass / dailyEstimates.length;
  return { acceptedBiomass, dailyEstimates };
};

export function evaluateDailyFeedRateBiomass(
  pond: SharedPond,
  dateKey: string,
  timeZone?: string,
): DailyFrEstimateResult | null {
  const harvestDate = normalizeFarmDateKey(pond.postHarvestBaselineDate, timeZone);
  const harvestEligible = harvestDate !== null && harvestDate <= dateKey;

  const hasHarvestAggregate = toFiniteNumber(pond.totalHarvestedPopulation) > 0 || toFiniteNumber(pond.totalHarvestedBiomass) > 0;
  if (hasHarvestAggregate && !harvestEligible) {
    return null;
  }

  const baselineDate = normalizeFarmDateKey(pond.baselineDate, timeZone);
  let latestKnownHarvestOrBaselineDate: string | null = harvestEligible ? harvestDate : null;
  if (baselineDate !== null && (!latestKnownHarvestOrBaselineDate || baselineDate > latestKnownHarvestOrBaselineDate)) {
    latestKnownHarvestOrBaselineDate = baselineDate;
  }

  if (latestKnownHarvestOrBaselineDate && dateKey <= latestKnownHarvestOrBaselineDate) {
    return null;
  }

  // No estimate is possible without a feed record for this day. Avoid preparing
  // the complete growth history for missing days in the five-day qualification.
  const rawSamplings = pond.samplings || [];
  let hasFeedOnDate = false;
  for (let index = 0; index < rawSamplings.length; index += 1) {
    const s = rawSamplings[index];
    if (!isBaselineSampling(s) && s.feedData && normalizeFarmDateKey(s.date, timeZone) === dateKey) {
      hasFeedOnDate = true;
      break;
    }
  }
  if (!hasFeedOnDate) return null;

  const ctx = buildIndexedPondContext(pond, null, timeZone);
  const feedRecordsOnDate: IndexedSampling[] = [];
  const sortedNonBaselineMbw: IndexedSampling[] = [];
  for (let index = 0; index < ctx.indexedSamplings.length; index += 1) {
    const item = ctx.indexedSamplings[index];
    if (item.isBase) continue;
    if (item.hasFeedData && item.dateKey === dateKey) feedRecordsOnDate.push(item);
    if (item.mbw > 0 && item.dateKey !== null && item.dateKey <= dateKey) sortedNonBaselineMbw.push(item);
  }
  if (feedRecordsOnDate.length === 0 || sortedNonBaselineMbw.length === 0) return null;
  sortedNonBaselineMbw.sort(
    (a, b) => compareDateKey(a.dateKey!, b.dateKey!) || (a.time ?? 0) - (b.time ?? 0) || a.index - b.index,
  );
  return evaluateDailyFrFromContext(ctx, dateKey, timeZone, feedRecordsOnDate, sortedNonBaselineMbw);
}

export function getConsecutiveQualifyingFeedRateBiomass(
  pond: SharedPond,
  currentDateKey: string,
  timeZone?: string,
): ConsecutiveFrQualification | null {
  const ctx = buildIndexedPondContext(pond, null, timeZone);
  return getConsecutiveFrFromContext(ctx, currentDateKey, timeZone);
}

export const calculatePondMetricsWithHarvest = (
  pond: SharedPond,
  timeZone?: string,
  options: PondCalculationOptions = {},
): PondMetricsWithHarvest => {
  const now = options.now || new Date();
  const currentDateKey = normalizeFarmDateKey(options.currentDateKey, timeZone)
    || (typeof now === 'string'
      ? normalizeFarmDateKey(now, timeZone) || getFarmDateKey(new Date(), timeZone)
      : getFarmDateKey(now, timeZone));

  const ctx = buildIndexedPondContext(pond, currentDateKey, timeZone);
  const {
    indexedSamplings,
    validSamplings,
    indexedMorts,
    initialPopulation,
    initialWeight,
    docStartDateKey,
    baselineDateKey,
    baselineTime,
    postHarvestDateKey,
    totalHarvestedPopulation,
    totalHarvestedBiomass,
    postHarvestPopulationValue,
    postHarvestBiomass,
    referenceSamplingId,
    referenceSamplingDate,
    referenceMbw,
  } = ctx;

  const baselinePopulation = getPondBaselinePopulation(pond);
  const latestSampling = validSamplings.length ? validSamplings[validSamplings.length - 1].sampling : undefined;
  let latestValidMbwItem: IndexedSampling | undefined;
  for (let index = validSamplings.length - 1; index >= 0; index -= 1) {
    if (validSamplings[index].mbw > 0) {
      latestValidMbwItem = validSamplings[index];
      break;
    }
  }
  const latestValidMbwSampling = latestValidMbwItem?.sampling;

  const hasPostHarvestPopulationAnchor = postHarvestDateKey !== null
    && postHarvestDateKey <= currentDateKey
    && postHarvestPopulationValue !== undefined
    && postHarvestPopulationValue !== null;
  const postHarvestPopulation = Math.max(0, toFiniteNumber(postHarvestPopulationValue));

  let samplingMortality = 0;
  let postBaselineSamplingMortality = 0;
  let postHarvestSamplingMortality = 0;
  let samplingMortalityWeight = 0;
  for (let index = 0; index < validSamplings.length; index += 1) {
    const item = validSamplings[index];
    if (item.isBase) continue;
    samplingMortality += item.mort;
    samplingMortalityWeight += (item.mort * item.mbw) / 1000;
    if (!baselineTime || (item.time ?? 0) >= baselineTime) {
      postBaselineSamplingMortality += item.mort;
    }
    if (hasPostHarvestPopulationAnchor && item.dateKey !== null && item.dateKey > postHarvestDateKey) {
      postHarvestSamplingMortality += item.mort;
    }
  }

  let dailyMortality = 0;
  let postBaselineDailyMortality = 0;
  let postHarvestDailyMortality = 0;
  let dailyMortalityWeight = 0;
  for (let index = 0; index < indexedMorts.length; index += 1) {
    const item = indexedMorts[index];
    dailyMortality += item.deduction;
    dailyMortalityWeight += (item.deduction * item.mbwAtRecord) / 1000;
    if (!baselineTime || (item.time ?? 0) >= baselineTime) {
      postBaselineDailyMortality += item.deduction;
    }
    if (hasPostHarvestPopulationAnchor && item.dateKey > postHarvestDateKey) {
      postHarvestDailyMortality += item.deduction;
    }
  }

  const postBaselineMortality = postBaselineSamplingMortality + postBaselineDailyMortality;
  const totalMortality = samplingMortality + dailyMortality;

  let recordBasedPopulation = baselinePopulation !== null
    ? Math.max(0, baselinePopulation - postBaselineMortality)
    : Math.max(0, initialPopulation - totalMortality);
  recordBasedPopulation = Math.max(0, recordBasedPopulation - totalHarvestedPopulation);

  const latestMbw =
    (latestValidMbwItem?.mbw) ||
    toFiniteNumber(pond.baselineMbw) ||
    initialWeight;
  const currentDoc = options.currentDoc === undefined
    ? docAtDateKey(
        ctx,
        typeof now === 'string'
          ? normalizeFarmDateKey(now, timeZone) || getFarmDateKey(new Date(), timeZone)
          : getFarmOperationalDateKey(now, timeZone),
      )
    : Math.max(0, Math.floor(toFiniteNumber(options.currentDoc)));
  const hasAgeAnchor = options.currentDoc !== undefined || Boolean(docStartDateKey);
  const postHarvestDoc = hasPostHarvestPopulationAnchor
    ? docAtDateKey(ctx, postHarvestDateKey)
    : 0;
  if (hasPostHarvestPopulationAnchor) {
    recordBasedPopulation = Math.min(
      recordBasedPopulation,
      Math.max(0, postHarvestPopulation - postHarvestSamplingMortality - postHarvestDailyMortality),
    );
  }

  let modelDays = currentDoc;
  let modelPopulation = initialPopulation;
  let modelStartDoc = 0;
  const baselineDoc = Math.max(0, ctx.baselineDoc);
  if (baselinePopulation !== null && baselineDateKey) {
    modelPopulation = baselinePopulation;
    modelDays = Math.max(0, differenceInFarmCalendarDays(currentDateKey, baselineDateKey));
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
  const mortalityModel = getMortalityModel(pond, currentDoc);
  const harvestDeductionFromModel = hasPostHarvestPopulationAnchor ? 0 : totalHarvestedPopulation;

  let biologicalPopulation: number | null = null;
  let lowBiologicalPopulation = recordBasedPopulation;
  let highBiologicalPopulation = recordBasedPopulation;
  if (hasAgeAnchor && modelPopulation > 0 && modelDays > 0) {
    const populationAfterExpectedLoss = (modelPopulation * calculateSurvivalRetention(
      mortalityModel,
      modelStartDoc,
      modelDays,
      'expected',
    ))
      - harvestDeductionFromModel;
    const populationAfterLowSurvival = (modelPopulation * calculateSurvivalRetention(
      mortalityModel,
      modelStartDoc,
      modelDays,
      'low_survival',
    ))
      - harvestDeductionFromModel;
    const populationAfterHighSurvival = (modelPopulation * calculateSurvivalRetention(
      mortalityModel,
      modelStartDoc,
      modelDays,
      'high_survival',
    ))
      - harvestDeductionFromModel;
    biologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, populationAfterExpectedLoss));
    lowBiologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, populationAfterLowSurvival));
    highBiologicalPopulation = Math.min(recordBasedPopulation, Math.max(0, populationAfterHighSurvival));
  }

  // Recent feed cross-check using pre-indexed samplings
  let recentFeed: RecentFeedCrossCheck = { biomassKg: null, population: null, days: 0, excludedAtypicalDays: 0 };
  if (currentDoc >= 15 && latestMbw >= 1.65) {
    const recordsByDate = new Map<string, IndexedSampling[]>();
    for (let index = 0; index < indexedSamplings.length; index += 1) {
      const item = indexedSamplings[index];
      if (item.isBase || !item.hasFeedData || item.dateKey === null) continue;
      const ageDays = differenceInFarmCalendarDays(currentDateKey, item.dateKey);
      if (ageDays < 0 || ageDays > 6) continue;
      const list = recordsByDate.get(item.dateKey);
      if (list) list.push(item);
      else recordsByDate.set(item.dateKey, [item]);
    }

    const dailyFeed: [string, number][] = [];
    let excludedAtypicalDays = 0;
    recordsByDate.forEach((records, dateKey) => {
      const canonical = selectCanonicalIndexedFeedRecord(records);
      if (!canonical || !canonical.feedData) return;
      const response = canonical.feedData.feedingResponse;
      if (response === 'weak' || response === 'strong') {
        excludedAtypicalDays += 1;
        return;
      }
      const amount = Math.max(0, toFiniteNumber(canonical.feedData.totalDailyFeed));
      if (amount > 0) dailyFeed.push([dateKey, amount]);
    });

    dailyFeed.sort((a, b) => compareDateKey(a[0], b[0]));
    const recentAmounts = dailyFeed.slice(-5).map((entry) => entry[1]);
    if (recentAmounts.length >= 3) {
      const feedRatePercent = getFeedRateFromMbw(latestMbw);
      if (feedRatePercent) {
        const biomassKg = median(recentAmounts) / (feedRatePercent / 100);
        recentFeed = {
          biomassKg,
          population: (biomassKg * 1000) / latestMbw,
          days: recentAmounts.length,
          excludedAtypicalDays,
        };
      } else {
        recentFeed = { biomassKg: null, population: null, days: recentAmounts.length, excludedAtypicalDays };
      }
    } else {
      recentFeed = { biomassKg: null, population: null, days: recentAmounts.length, excludedAtypicalDays };
    }
  }

  const feedDifference = biologicalPopulation && recentFeed.population
    ? Math.abs(recentFeed.population - biologicalPopulation) / biologicalPopulation
    : Number.POSITIVE_INFINITY;
  const feedAgrees = biologicalPopulation !== null && recentFeed.population !== null && feedDifference <= 0.35;
  let currentPopulation = biologicalPopulation ?? recordBasedPopulation;
  let lowPopulation = biologicalPopulation === null ? recordBasedPopulation : lowBiologicalPopulation;
  let highPopulation = biologicalPopulation === null ? recordBasedPopulation : highBiologicalPopulation;
  let method: PondBiomassEstimate['method'] = biologicalPopulation === null ? 'record_only' : 'biological';

  currentPopulation = Math.round(Math.max(0, currentPopulation));
  lowPopulation = Math.min(currentPopulation, Math.round(Math.max(0, lowPopulation)));
  highPopulation = Math.max(currentPopulation, Math.round(Math.max(0, highPopulation)));
  const latestSamplingId = latestValidMbwSampling?.id || '';
  const latestSamplingDate = latestValidMbwSampling?.date || '';
  const hasPostHarvestBiomass = postHarvestBiomass !== undefined && postHarvestBiomass !== null;
  const sameReferenceSampling = referenceSamplingId
    ? latestSamplingId === referenceSamplingId
    : latestSamplingDate === referenceSamplingDate;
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
  let lowEstimateKg = canUsePostHarvestBiomass
    ? currentBiomass
    : (lowPopulation * latestMbw) / 1000;
  let highEstimateKg = canUsePostHarvestBiomass
    ? currentBiomass
    : (highPopulation * latestMbw) / 1000;

  let frQualification = !options.skipFrOverride
    ? getConsecutiveFrFromContext(ctx, currentDateKey, timeZone)
    : null;

  if (frQualification) {
    const acceptedBiomass = frQualification.acceptedBiomass;
    const maxBiomassFromRecord = (recordBasedPopulation * latestMbw) / 1000;
    if (acceptedBiomass > maxBiomassFromRecord + 1e-9) {
      // Keep the record-derived cap authoritative instead of disguising a capped value as an FR average.
      frQualification = null;
    }
  }

  if (frQualification) {
    const acceptedBiomass = frQualification.acceptedBiomass;
    const normalPopulation = currentPopulation;
    const normalLowPopulation = lowPopulation;
    const normalHighPopulation = highPopulation;

    const rawPopulation = latestMbw > 0 ? Math.round((acceptedBiomass * 1000) / latestMbw) : currentPopulation;
    currentPopulation = clamp(rawPopulation, 0, recordBasedPopulation);

    currentBiomass = acceptedBiomass;

    const lowRatio = (currentPopulation > 0 && normalPopulation > 0) ? normalLowPopulation / normalPopulation : 0.9;
    const highRatio = (currentPopulation > 0 && normalPopulation > 0) ? normalHighPopulation / normalPopulation : 1.1;
    lowPopulation = clamp(Math.round(currentPopulation * Math.min(1, lowRatio)), 0, currentPopulation);
    highPopulation = clamp(Math.round(currentPopulation * Math.max(1, highRatio)), currentPopulation, recordBasedPopulation);

    lowEstimateKg = (lowPopulation * latestMbw) / 1000;
    highEstimateKg = (highPopulation * latestMbw) / 1000;
    method = 'biological_feed';
  }

  const warnings: string[] = [];
  if (!hasAgeAnchor) warnings.push('age_missing_record_only');
  if (hasAgeAnchor && biologicalPopulation !== null) warnings.push('mortality_logs_are_minimum');
  if (!frQualification && currentDoc >= 15 && recentFeed.days < 3) warnings.push('recent_feed_cross_check_unavailable');
  if (!frQualification && recentFeed.population !== null && !feedAgrees) warnings.push('feed_biomass_disagreement');
  if (recentFeed.excludedAtypicalDays > 0) warnings.push('atypical_feed_days_excluded');
  const confidence: PondBiomassEstimate['confidence'] = frQualification !== null || method === 'post_harvest' ||
    mortalityModel.calibrated || baselinePopulation !== null
    ? 'medium'
    : 'low';
  const biomassEstimate: PondBiomassEstimate = {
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
  };

  // Single-pass total feed consumed (matches getPondTotalFeedConsumed(effectivePond))
  const pondLevelFeed = toFiniteNumber(pond.baselineCumulativeFeed);
  let baselineFeed = pondLevelFeed > 0 ? pondLevelFeed : 0;
  if (pondLevelFeed <= 0) {
    for (let index = 0; index < indexedSamplings.length; index += 1) {
      const item = indexedSamplings[index];
      if (!item.isBase) continue;
      const feedFromBaseline = toFiniteNumber(item.sampling.cumulativeFeedToDate)
        || (item.feed > 0 ? item.feed : toFiniteNumber(item.sampling.feedData?.totalDailyFeed));
      if (feedFromBaseline > baselineFeed) baselineFeed = feedFromBaseline;
    }
  }
  const opBaseDate = baselineFeed > 0 ? normalizeFarmDateKey(pond.baselineDate) : null;
  const feedByDateAll = new Map<string, IndexedSampling[]>();
  let undatedFeedSum = 0;
  let samplingFeedSum = 0;
  let hasAnyFeedData = false;
  for (let index = 0; index < indexedSamplings.length; index += 1) {
    const item = indexedSamplings[index];
    if (item.isBase) continue;
    const rawDate = item.sampling.date;
    // Plain YYYY-MM-DD literals normalize identically in any timezone; ISO strings use UTC like getPondOperationalFeed.
    const utcDateKey = !timeZone || (typeof rawDate === 'string' && rawDate === item.dateKey)
      ? item.dateKey
      : normalizeFarmDateKey(rawDate);
    if (opBaseDate && utcDateKey !== null && utcDateKey <= opBaseDate) continue;
    if (item.hasFeedData) {
      hasAnyFeedData = true;
      if (utcDateKey) {
        const list = feedByDateAll.get(utcDateKey);
        if (list) list.push(item);
        else feedByDateAll.set(utcDateKey, [item]);
      } else {
        undatedFeedSum += Math.max(0, toFiniteNumber(item.sampling.feedData?.totalDailyFeed));
      }
    }
    if (!hasAnyFeedData && (item.mbw > 0 || item.mort > 0 || item.feed > 0)) {
      samplingFeedSum += item.feed;
    }
  }
  let operationalFeed = samplingFeedSum;
  if (hasAnyFeedData) {
    operationalFeed = undatedFeedSum;
    feedByDateAll.forEach((records) => {
      const canonical = selectCanonicalIndexedFeedRecord(records);
      if (canonical) {
        operationalFeed += getFeedManagementAmount(canonical);
      }
    });
  }
  const totalFeedConsumed = Math.max(0, baselineFeed + operationalFeed);

  // Precompute the growth timeline for calculateAdg(effectivePond, timeZone) without re-parsing dates.
  const effectivePond: GrowthPond = {
    docStart: pond.docStart,
    initialWeight: pond.initialWeight,
    baselineDate: pond.baselineDate,
    baselineMbw: pond.baselineMbw,
  };
  const growthTimeline: DatedGrowthSampling[] = [];
  for (let index = 0; index < indexedSamplings.length; index += 1) {
    const item = indexedSamplings[index];
    if (item.dateKey !== null && item.mbw > 0) {
      growthTimeline.push({
        sampling: item.sampling,
        date: item.dateKey,
        time: item.time ?? 0,
        index: item.index,
      });
    }
  }
  growthTimeline.sort((a, b) => compareDateKey(a.date, b.date) || a.time - b.time || a.index - b.index);
  precomputedGrowthTimelines.set(effectivePond, growthTimeline);

  const adjustedSR = initialPopulation > 0 ? (currentPopulation / initialPopulation) * 100 : 0;
  const producedBiomass = currentBiomass + totalHarvestedBiomass;
  const adjustedFCR = producedBiomass > 0 ? totalFeedConsumed / producedBiomass : 0;
  const initialBiomass = (initialPopulation * initialWeight) / 1000;
  const biomassGain = producedBiomass - initialBiomass;
  const biomassGainFCR = biomassGain > 0 ? totalFeedConsumed / biomassGain : 0;
  const totalMortalityWeight = samplingMortalityWeight + dailyMortalityWeight;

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
    totalMortalityWeight,
    biomassEstimate,
    latestSampling,
    latestValidMbwSampling,
  };
};

export const detectFeedBiomassMismatchInsight = (
  pond: SharedPond,
  options: { thresholdPercent?: number; requiredRecords?: number } = {},
): FeedBiomassMismatchInsight | null => {
  const thresholdPercent = options.thresholdPercent ?? 20;
  const requiredRecords = options.requiredRecords ?? 2;
  // For non-integer requiredRecords > 1 (including +Infinity), Array.prototype.slice(-requiredRecords)
  // truncates toward zero and can never yield at least requiredRecords elements.
  if (requiredRecords > 1 && !Number.isInteger(requiredRecords)) return null;

  const sortedSamplings = sortByDateAsc(pond.samplings || []);
  const candidates: {
    index: number;
    sampling: SharedSampling;
    mbw: number;
    feedKg: number;
    feedRatePercent: number;
  }[] = [];
  for (let index = 0; index < sortedSamplings.length; index += 1) {
    const sampling = sortedSamplings[index];
    if (isBaselineSampling(sampling)) continue;
    const mbw = getSamplingMbw(sampling);
    const feedKg = getSamplingFeedAmount(sampling);
    const feedRatePercent = getFeedRateFromMbw(mbw);
    if (mbw <= 0 || feedKg <= 0 || !feedRatePercent) continue;
    candidates.push({ index, sampling, mbw, feedKg, feedRatePercent });
  }

  const useBoundedReverseScan = Number.isInteger(requiredRecords) && requiredRecords >= 1;
  if (useBoundedReverseScan && candidates.length < requiredRecords) return null;

  let recentRecords: FeedBiomassMismatchRecord[];
  if (requiredRecords === Number.NEGATIVE_INFINITY) {
    recentRecords = [];
  } else {
    const samplingTimes = sortedSamplings.map((item) => getValidTime(item.date));
    const mortalityRecords = pond.mortalityRecords || [];
    const mortalityTimes = mortalityRecords.map((record) => getValidTime(record.date));

    const evaluateCandidate = (candidate: typeof candidates[number]): FeedBiomassMismatchRecord | null => {
      const { index, sampling, mbw, feedKg, feedRatePercent } = candidate;
      const samplingTime = samplingTimes[index];
      const metricsToDate = calculatePondMetricsWithHarvest({
        ...pond,
        samplings: sortedSamplings.filter((item, itemIndex) => {
          const itemTime = samplingTimes[itemIndex];
          if (itemTime === null || samplingTime === null) return item === sampling;
          return itemTime <= samplingTime;
        }),
        mortalityRecords: samplingTime === null
          ? []
          : mortalityRecords.filter((_, recordIndex) => {
            const recordTime = mortalityTimes[recordIndex];
            return recordTime !== null && recordTime <= samplingTime;
          }),
      }, undefined, {
        now: samplingTime === null ? undefined : new Date(samplingTime),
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
    };

    if (useBoundedReverseScan) {
      // Walk newest qualifying candidates first and stop as soon as requiredRecords
      // are collected or a recent qualifying record falls below thresholdPercent.
      const recentRecordsReversed: FeedBiomassMismatchRecord[] = [];
      for (let candidateIndex = candidates.length - 1; candidateIndex >= 0; candidateIndex -= 1) {
        if (recentRecordsReversed.length + (candidateIndex + 1) < requiredRecords) return null;
        const record = evaluateCandidate(candidates[candidateIndex]);
        if (!record) continue;
        if (!(record.differencePercent >= thresholdPercent)) return null;
        recentRecordsReversed.push(record);
        if (recentRecordsReversed.length === requiredRecords) break;
      }
      if (recentRecordsReversed.length < requiredRecords) return null;
      recentRecords = recentRecordsReversed.reverse();
    } else {
      // Preserve exact slice(-requiredRecords) semantics for <= 0, 0 < requiredRecords < 1, and NaN.
      const qualifyingRecords: FeedBiomassMismatchRecord[] = [];
      for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
        const record = evaluateCandidate(candidates[candidateIndex]);
        if (record) qualifyingRecords.push(record);
      }
      recentRecords = qualifyingRecords.slice(-requiredRecords);
    }
  }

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
