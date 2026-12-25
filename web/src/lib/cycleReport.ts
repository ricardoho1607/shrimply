import { getFarmDateKey, getFarmOperationalDateKey, normalizeFarmDateKey } from '../../../shared/farmDate';
import { monetaryValue } from '../../../shared/financeIntegrity';
import { scopeExpenseRecords, scopeExpenseRecordsForPonds, type ExpenseAllocationLink } from '../../../shared/financeExpenseAllocation';
import { savedUsageCost, isCycleOperatingExpense, isMaintenanceExpense } from '../../../shared/reportingIntegrity';
import {
  getPondCurrentDoc,
  getSamplingFeedAmount,
  getSamplingMbw,
  isBaselineSampling,
  toFiniteNumber,
  type SharedPond,
  type SharedSampling,
} from '../../../shared/pondCalculations';
import { getPreviousEnterpriseCycleForSameBlocks } from '../../../shared/enterpriseCycles';

export interface CycleReportCycle {
  id: string;
  cycleName: string;
  status: 'planning' | 'stocking' | 'active' | 'closing' | 'closed';
  blockIds?: string[] | null;
  blockId?: string | null;
  plannedStartDate?: string;
  stockingStartDate?: string;
  stockingEndDate?: string;
  closedAt?: string;
}

export interface CycleReportPondSource extends SharedPond {
  id: string;
  pondName: string;
  blockId?: string;
  pondArea?: number;
  area?: number;
  density?: number;
  supplier?: string;
  plSupplier?: string;
  cycleId?: string;
  cycleStatus?: 'active' | 'ended';
  cycleStartedAt?: string;
  cycleEndedAt?: string;
  cycleEndReason?: 'harvested' | 'disease' | 'reset' | 'other';
  samplings?: (SharedSampling & {
    phMorning?: string | number | null;
    phEvening?: string | number | null;
    doMorning?: string | number | null;
    doEvening?: string | number | null;
    transparency?: string | number | null;
    salinity?: string | number | null;
    temperature?: string | number | null;
    ammonia?: string | number | null;
    operationalNotes?: string | null;
    weatherEvent?: string | null;
    waterExchangePercent?: string | number | null;
    sludgeLoad?: string | null;
    surfaceScum?: boolean | null;
    shrimpBehaviour?: string | null;
  })[] | null;
}

export interface CycleReportHarvestRecord {
  voided?: boolean;
  id: string;
  date: string;
  cycleId?: string;
  ponds: Array<{
    pondId: string;
    cycleId?: string;
    pondCycleId?: string;
    harvestType?: 'partial' | 'final';
    biomass?: number | string;
    size?: number | string;
    price?: number | string;
    subBiomass?: number | string;
    subSize?: number | string;
    subPrice?: number | string;
  }>;
}

interface UsageHistory {
  source?: string;
  pondId?: string;
  cycleId?: string;
  quantity?: number | string;
  totalCost?: number | string;
  unitPrice?: number | string;
}

export interface CycleReportInventoryItem {
  usageHistory?: UsageHistory[];
}

export interface CycleReportExpense {
  voided?: boolean;
  amount?: number | string;
  category?: string;
  reference?: string;
  cycleId?: string;
  pondAllocations?: ExpenseAllocationLink[];
}

export interface CycleReportAsset {
  maintenanceHistory?: Array<{
    cycleId?: string;
    cost?: number | string;
  }>;
}

export interface WebCycleReport {
  cycle: CycleReportCycle;
  harvestRecords: CycleReportHarvestRecord[];
  ponds: Array<{
    id: string;
    pondName: string;
    supplier: string;
    status: 'active' | 'ended';
    stockingDate?: string;
    endedAt?: string;
    doc: number;
    area: number;
    initialPopulation: number;
    initialWeight: number;
    latestMbw: number;
    previousMbw: number;
    mbwTrend: number[];
    totalFeedUsed: number;
    harvestedBiomass: number;
    harvestedPopulation: number;
    finalHarvestMbw: number;
    averageHarvestMbw: number;
    productivityKgPerHa: number;
    actualSurvivalRate: number;
    actualFcr: number;
    hasFinalHarvest: boolean;
    closureReason?: CycleReportPondSource['cycleEndReason'];
    isNonHarvestClosure: boolean;
  }>;
  notes: {
    severity: 'info' | 'warning';
    key: 'noPonds' | 'noHarvestRecords' | 'missingFeedCost' | 'missingAdditiveCost' | 'noMbwSampling' | 'maintenancePosting' | 'cycleNotClosed';
    pondName?: string;
    message: string;
  }[];
  comparison?: {
    cycleName: string;
    yieldTonPerHa: number;
    overallActualSurvivalRate: number;
    actualFcr: number;
    averageHarvestMbw: number;
    grossMargin: number;
  };
  totals: {
    pondCount: number;
    totalArea: number;
    initialPopulation: number;
    harvestedPopulation: number;
    harvestedBiomass: number;
    harvestRevenue: number;
    averageHarvestMbw: number;
    costs: {
      feed: number;
      additives: number;
      maintenance: number;
      manualExpenses: number;
      total: number;
    };
    grossProfit: number;
    costPerKg: number;
    revenuePerKg: number;
    profitPerKg: number;
    yieldTonPerHa: number;
    overallActualSurvivalRate: number;
    actualFcr: number;
    sampledPondCount: number;
    samplingCoverage: number;
    waterQualityPondCount: number;
    waterQualityRecordCount: number;
  };
}

const DAYS_IN_MONTH = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

interface ParsedDateKey {
  dateKey: string;
  utcTime: number;
}

const parsePlainDateKey = (value: string): ParsedDateKey | null | undefined => {
  const trimmed = value.trim();
  if (trimmed.length !== 10 || trimmed.charCodeAt(4) !== 45 || trimmed.charCodeAt(7) !== 45) {
    return undefined;
  }
  let year = 0;
  for (let i = 0; i < 4; i += 1) {
    const digit = trimmed.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return undefined;
    year = year * 10 + digit;
  }
  const m1 = trimmed.charCodeAt(5) - 48;
  const m2 = trimmed.charCodeAt(6) - 48;
  if (m1 < 0 || m1 > 9 || m2 < 0 || m2 > 9) return undefined;
  const month = m1 * 10 + m2;
  const d1 = trimmed.charCodeAt(8) - 48;
  const d2 = trimmed.charCodeAt(9) - 48;
  if (d1 < 0 || d1 > 9 || d2 < 0 || d2 > 9) return undefined;
  const day = d1 * 10 + d2;
  if (month < 1 || month > 12) return null;
  const maxDay = month === 2 && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)
    ? 29
    : DAYS_IN_MONTH[month];
  if (day < 1 || day > maxDay) return null;
  return { dateKey: trimmed, utcTime: Date.UTC(year, month - 1, day) };
};

const fastNormalizeDateKey = (value: unknown, timeZone?: string): string | null => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string') {
    const parsed = parsePlainDateKey(value);
    if (parsed !== undefined) return parsed ? parsed.dateKey : null;
  }
  return normalizeFarmDateKey(value, timeZone);
};

const getDateTime = (value?: string): number | null => {
  if (!value) return null;
  const timestamp = typeof value === 'string' ? Date.parse(value) : new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const usageCost = savedUsageCost;

const isNonEmptyValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'number' || typeof value === 'boolean') return true;
  if (typeof value === 'string') return value.trim() !== '';
  return String(value).trim() !== '';
};

const hasWaterQualityData = (sampling: NonNullable<CycleReportPondSource['samplings']>[number]): boolean => (
  isNonEmptyValue(sampling.phMorning)
  || isNonEmptyValue(sampling.phEvening)
  || isNonEmptyValue(sampling.doMorning)
  || isNonEmptyValue(sampling.doEvening)
  || isNonEmptyValue(sampling.transparency)
  || isNonEmptyValue(sampling.salinity)
  || isNonEmptyValue(sampling.temperature)
  || isNonEmptyValue(sampling.ammonia)
  || isNonEmptyValue(sampling.operationalNotes)
  || isNonEmptyValue(sampling.weatherEvent)
  || isNonEmptyValue(sampling.waterExchangePercent)
  || isNonEmptyValue(sampling.sludgeLoad)
  || isNonEmptyValue(sampling.surfaceScum)
  || isNonEmptyValue(sampling.shrimpBehaviour)
);

interface PondHarvestAccumulator {
  biomass: number;
  population: number;
  finalBiomass: number;
  finalPopulation: number;
  weightedHarvestMbw: number;
  weightedHarvestBiomass: number;
}

interface FinalHarvestEntry {
  recordIndex: number;
  date: string;
  pondCycleId?: string;
}

interface PondSamplingSummary {
  totalFeedConsumed: number;
  latestMbw: number;
  previousMbw: number;
  mbwTrend: number[];
  hasMbwSampling: boolean;
  waterQualityRecordCount: number;
}

interface CanonicalFeedEntry {
  sampling: SharedSampling;
  time: number | undefined;
}

const getFinalHarvestDatesForPond = (
  pond: CycleReportPondSource,
  finalByPondId: Map<string, FinalHarvestEntry[]>,
  finalByPondCycleId: Map<string, FinalHarvestEntry[]>,
): string[] => {
  const byPondId = finalByPondId.get(pond.id);
  const byPondCycleId = pond.pondCycleId ? finalByPondCycleId.get(pond.pondCycleId) : undefined;
  if (!byPondId && !byPondCycleId) return [];

  const seenRecordIndexes = new Set<number>();
  const dates: string[] = [];

  if (byPondId) {
    for (let i = 0; i < byPondId.length; i += 1) {
      const entry = byPondId[i];
      if (pond.pondCycleId && entry.pondCycleId && pond.pondCycleId !== entry.pondCycleId) continue;
      if (seenRecordIndexes.has(entry.recordIndex)) continue;
      seenRecordIndexes.add(entry.recordIndex);
      dates.push(entry.date);
    }
  }
  if (byPondCycleId) {
    for (let i = 0; i < byPondCycleId.length; i += 1) {
      const entry = byPondCycleId[i];
      if (seenRecordIndexes.has(entry.recordIndex)) continue;
      seenRecordIndexes.add(entry.recordIndex);
      dates.push(entry.date);
    }
  }
  if (dates.length > 1) dates.sort();
  return dates;
};

const summarizePondSamplings = (
  pond: CycleReportPondSource,
  currentDateKey: string,
  timeZone?: string,
): PondSamplingSummary => {
  const samplings = pond.samplings;
  const pondLevelFeed = toFiniteNumber(pond.baselineCumulativeFeed);
  let baseFeed = pondLevelFeed > 0 ? pondLevelFeed : 0;

  if (!samplings || samplings.length === 0) {
    return {
      totalFeedConsumed: Math.max(0, baseFeed),
      latestMbw: toFiniteNumber(pond.baselineMbw || pond.initialWeight || 0),
      previousMbw: 0,
      mbwTrend: [],
      hasMbwSampling: false,
      waterQualityRecordCount: 0,
    };
  }

  // Only pre-scan baseline samplings when pond-level baseline feed is absent and a baselineDate cutoff exists.
  const preScannedBaselineFeed = pondLevelFeed > 0 || Boolean(pond.baselineDate);
  if (pondLevelFeed <= 0 && pond.baselineDate) {
    for (let i = 0; i < samplings.length; i += 1) {
      const sampling = samplings[i];
      if (!isBaselineSampling(sampling)) continue;
      const dateKeyTz = fastNormalizeDateKey(sampling.date, timeZone);
      if (dateKeyTz !== null && dateKeyTz > currentDateKey) continue;
      const feedValue = toFiniteNumber(sampling.cumulativeFeedToDate) || getSamplingFeedAmount(sampling);
      if (feedValue > baseFeed) baseFeed = feedValue;
    }
  }
  const baselineDate = baseFeed > 0 ? fastNormalizeDateKey(pond.baselineDate) : null;

  const feedByDate = new Map<string, CanonicalFeedEntry>();
  let undatedFeedSum = 0;
  let samplingFeedSum = 0;
  let hasFeedData = false;

  const mbwItems: Array<{ value: number; time: number }> = [];
  let hasMbw = false;
  let latestMbwValue = 0;
  let latestMbwTime = 0;
  let prevMbwTime = 0;
  let mbwNeedsSort = false;
  let waterQualityRecordCount = 0;

  for (let i = 0; i < samplings.length; i += 1) {
    const sampling = samplings[i];
    if (hasWaterQualityData(sampling)) waterQualityRecordCount += 1;

    const isBaseline = isBaselineSampling(sampling);
    const rawDate = sampling.date;
    const plainDate = typeof rawDate === 'string' && rawDate.length > 0 ? parsePlainDateKey(rawDate) : undefined;
    const dateKeyTz = plainDate !== undefined
      ? (plainDate ? plainDate.dateKey : null)
      : fastNormalizeDateKey(rawDate, timeZone);

    if (isBaseline) {
      if (!preScannedBaselineFeed && (dateKeyTz === null || dateKeyTz <= currentDateKey)) {
        const feedValue = toFiniteNumber(sampling.cumulativeFeedToDate) || getSamplingFeedAmount(sampling);
        if (feedValue > baseFeed) baseFeed = feedValue;
      }
      continue;
    }

    const mbw = toFiniteNumber(sampling.mbw || sampling.abw);
    if (mbw > 0) {
      const time = plainDate ? plainDate.utcTime : (getDateTime(rawDate) ?? 0);
      if (!hasMbw) {
        hasMbw = true;
        latestMbwValue = mbw;
        latestMbwTime = time;
      } else {
        // Strict > preserves the first element on ties, matching descending stable sort[0].
        if (time > latestMbwTime) {
          latestMbwValue = mbw;
          latestMbwTime = time;
        }
        if (time < prevMbwTime) mbwNeedsSort = true;
      }
      prevMbwTime = time;
      mbwItems.push({ value: mbw, time });
    }

    if (dateKeyTz === null || dateKeyTz > currentDateKey) continue;

    let dateKeyUtc: string | null | undefined;
    if (baselineDate !== null) {
      dateKeyUtc = plainDate !== undefined
        ? (plainDate ? plainDate.dateKey : null)
        : fastNormalizeDateKey(rawDate);
      if (dateKeyUtc !== null && dateKeyUtc <= baselineDate) continue;
    }

    if (sampling.feedData) {
      hasFeedData = true;
      if (dateKeyUtc === undefined) {
        dateKeyUtc = plainDate !== undefined
          ? (plainDate ? plainDate.dateKey : null)
          : fastNormalizeDateKey(rawDate);
      }
      if (dateKeyUtc) {
        const prev = feedByDate.get(dateKeyUtc);
        if (!prev) {
          feedByDate.set(dateKeyUtc, {
            sampling,
            time: plainDate ? plainDate.utcTime : undefined,
          });
        } else {
          const prevTime = prev.time !== undefined
            ? prev.time
            : (prev.time = getDateTime(prev.sampling.date) ?? Number.NEGATIVE_INFINITY);
          const nextTime = plainDate
            ? plainDate.utcTime
            : (getDateTime(rawDate) ?? Number.NEGATIVE_INFINITY);
          if (
            nextTime > prevTime
            || (nextTime === prevTime && (sampling.id ?? '').localeCompare(prev.sampling.id ?? '') > 0)
          ) {
            prev.sampling = sampling;
            prev.time = nextTime;
          }
        }
      } else {
        undatedFeedSum += Math.max(0, toFiniteNumber(sampling.feedData.totalDailyFeed));
      }
    } else if (!hasFeedData) {
      const feed = toFiniteNumber(sampling.feed);
      if (feed > 0 || getSamplingMbw(sampling) > 0 || toFiniteNumber(sampling.mortality) > 0) {
        samplingFeedSum += feed;
      }
    }
  }

  let operationalFeed = samplingFeedSum;
  if (hasFeedData) {
    operationalFeed = undatedFeedSum;
    feedByDate.forEach((entry) => {
      operationalFeed += Math.max(0, toFiniteNumber(entry.sampling.feedData?.totalDailyFeed));
    });
  }

  if (mbwNeedsSort) {
    mbwItems.sort((first, second) => first.time - second.time);
  }
  const trendStart = Math.max(0, mbwItems.length - 5);
  const mbwTrend: number[] = [];
  for (let i = trendStart; i < mbwItems.length; i += 1) {
    mbwTrend.push(mbwItems[i].value);
  }

  return {
    totalFeedConsumed: Math.max(0, baseFeed + operationalFeed),
    latestMbw: hasMbw ? latestMbwValue : toFiniteNumber(pond.baselineMbw || pond.initialWeight || 0),
    previousMbw: mbwTrend.length > 1 ? mbwTrend[mbwTrend.length - 2] : 0,
    mbwTrend,
    hasMbwSampling: hasMbw,
    waterQualityRecordCount,
  };
};

const sumInventoryCosts = (
  items: CycleReportInventoryItem[],
  cycleId: string,
  cyclePondIds: Set<string>,
  selectedIds: Set<string> | null,
): { cost: number; hasMissingCost: boolean } => {
  let cost = 0;
  let hasMissingCost = false;
  for (let i = 0; i < items.length; i += 1) {
    const history = items[i].usageHistory;
    if (!history || history.length === 0) continue;
    for (let j = 0; j < history.length; j += 1) {
      const usage = history[j];
      if (usage.source === 'treatmentMixProduction') continue;
      if (selectedIds && !(usage.pondId && selectedIds.has(usage.pondId))) continue;
      const matchesCycle = usage.cycleId
        ? usage.cycleId === cycleId
        : Boolean(usage.pondId && cyclePondIds.has(usage.pondId));
      if (!matchesCycle) continue;
      const amount = usageCost(usage);
      if (!Number.isFinite(amount)) hasMissingCost = true;
      cost += amount;
    }
  }
  return { cost, hasMissingCost };
};

export function buildWebCycleReport({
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
}: {
  cycle: CycleReportCycle;
  cycles?: CycleReportCycle[];
  ponds: CycleReportPondSource[];
  harvestRecords: CycleReportHarvestRecord[];
  feeds: CycleReportInventoryItem[];
  additives: CycleReportInventoryItem[];
  expenses: CycleReportExpense[];
  assets: CycleReportAsset[];
  timeZone?: string;
  includeComparison?: boolean;
  pondId?: string;
  pondIds?: string[];
}): WebCycleReport {
  const now = new Date();
  const currentDateKey = getFarmDateKey(now, timeZone);
  const operationalDateKey = getFarmOperationalDateKey(now, timeZone);

  const selectedIds = pondIds !== undefined ? new Set(pondIds) : pondId ? new Set([pondId]) : null;
  const cyclePonds = ponds.filter((pond) => pond.cycleId === cycle.id && (!selectedIds || selectedIds.has(pond.id)));
  const cyclePondIds = new Set(cyclePonds.map((pond) => pond.id));

  const matchedHarvestRecords: CycleReportHarvestRecord[] = [];
  const harvestByPond = new Map<string, PondHarvestAccumulator>();
  const finalByPondId = new Map<string, FinalHarvestEntry[]>();
  const finalByPondCycleId = new Map<string, FinalHarvestEntry[]>();
  let harvestRevenue = 0;

  for (let i = 0; i < harvestRecords.length; i += 1) {
    const record = harvestRecords[i];
    if (record.voided) continue;
    const lines = record.ponds;
    if (!lines || lines.length === 0) continue;

    let matchedLines: CycleReportHarvestRecord['ponds'] | null = null;
    const recordIndex = matchedHarvestRecords.length;
    const recordDate = record.date;

    for (let j = 0; j < lines.length; j += 1) {
      const line = lines[j];
      if (selectedIds && !selectedIds.has(line.pondId)) continue;
      const matchesCycle = line.cycleId
        ? line.cycleId === cycle.id
        : record.cycleId
          ? record.cycleId === cycle.id
          : cyclePondIds.has(line.pondId);
      if (!matchesCycle) continue;

      if (!matchedLines) matchedLines = [];
      matchedLines.push(line);

      const mainBiomass = toFiniteNumber(line.biomass);
      const subBiomass = toFiniteNumber(line.subBiomass);
      const mainSize = toFiniteNumber(line.size);
      const subSize = toFiniteNumber(line.subSize);

      if (line.cycleId === cycle.id || cyclePondIds.has(line.pondId)) {
        harvestRevenue += (mainBiomass * toFiniteNumber(line.price))
          + (subBiomass * toFiniteNumber(line.subPrice));
      }

      let acc = harvestByPond.get(line.pondId);
      if (!acc) {
        acc = {
          biomass: 0,
          population: 0,
          finalBiomass: 0,
          finalPopulation: 0,
          weightedHarvestMbw: 0,
          weightedHarvestBiomass: 0,
        };
        harvestByPond.set(line.pondId, acc);
      }
      const mainPopulation = mainBiomass * mainSize;
      const subPopulation = subBiomass * subSize;
      acc.biomass += mainBiomass + subBiomass;
      acc.population += mainPopulation + subPopulation;
      if (mainBiomass > 0 && mainSize > 0) {
        acc.weightedHarvestMbw += mainBiomass * (1000 / mainSize);
        acc.weightedHarvestBiomass += mainBiomass;
      }
      if (subBiomass > 0 && subSize > 0) {
        acc.weightedHarvestMbw += subBiomass * (1000 / subSize);
        acc.weightedHarvestBiomass += subBiomass;
      }
      if (line.harvestType === 'final') {
        acc.finalBiomass += mainBiomass + subBiomass;
        acc.finalPopulation += mainPopulation + subPopulation;
        if (recordDate) {
          const entry: FinalHarvestEntry = {
            recordIndex,
            date: recordDate,
            pondCycleId: line.pondCycleId || undefined,
          };
          let byId = finalByPondId.get(line.pondId);
          if (!byId) {
            byId = [];
            finalByPondId.set(line.pondId, byId);
          }
          byId.push(entry);
          if (line.pondCycleId) {
            let byCycleId = finalByPondCycleId.get(line.pondCycleId);
            if (!byCycleId) {
              byCycleId = [];
              finalByPondCycleId.set(line.pondCycleId, byCycleId);
            }
            byCycleId.push(entry);
          }
        }
      }
    }

    if (matchedLines) {
      matchedHarvestRecords.push({ ...record, ponds: matchedLines });
    }
  }

  const { cost: feedCost, hasMissingCost: hasMissingFeedCost } = sumInventoryCosts(
    feeds,
    cycle.id,
    cyclePondIds,
    selectedIds,
  );
  const { cost: additiveCost, hasMissingCost: hasMissingAdditiveCost } = sumInventoryCosts(
    additives,
    cycle.id,
    cyclePondIds,
    selectedIds,
  );

  // Finance is the posting source; asset-register entries are retained as supporting history.
  const operatingExpenses = (selectedIds ? scopeExpenseRecordsForPonds(expenses, cycle.id, cyclePonds, ponds) : scopeExpenseRecords(expenses, cycle.id, ponds)).filter(isCycleOperatingExpense);
  let maintenanceCost = 0;
  let manualExpenses = 0;
  for (let i = 0; i < operatingExpenses.length; i += 1) {
    const expense = operatingExpenses[i];
    const value = monetaryValue(expense.amount) ?? Number.NaN;
    if (isMaintenanceExpense(expense)) maintenanceCost += value;
    else manualExpenses += value;
  }

  let sampledPondCount = 0;
  let waterQualityPondCount = 0;
  let waterQualityRecordCount = 0;
  let harvestedBiomass = 0;
  let harvestedPopulation = 0;
  let initialPopulation = 0;
  let totalArea = 0;
  let fcrBiomassGain = 0;
  let fcrFeedUsed = 0;
  let weightedAverageHarvestMbw = 0;
  const noMbwPondNames: string[] = [];

  const reportPonds = cyclePonds.map((pond) => {
    const samplingSummary = summarizePondSamplings(pond, currentDateKey, timeZone);
    if (samplingSummary.hasMbwSampling) sampledPondCount += 1;
    else noMbwPondNames.push(pond.pondName);
    if (samplingSummary.waterQualityRecordCount > 0) {
      waterQualityPondCount += 1;
      waterQualityRecordCount += samplingSummary.waterQualityRecordCount;
    }

    const harvest = harvestByPond.get(pond.id);
    const pondHarvestedBiomass = (harvest ? harvest.biomass : 0) || toFiniteNumber(pond.totalHarvestedBiomass);
    const pondHarvestedPopulation = (harvest ? harvest.population : 0) || toFiniteNumber(pond.totalHarvestedPopulation);
    const pondInitialPopulation = toFiniteNumber(pond.initialPopulation || pond.initialStock);
    const pondInitialWeight = toFiniteNumber(pond.initialWeight || 0.5);
    const initialBiomass = (pondInitialPopulation * pondInitialWeight) / 1000;
    const biomassGain = pondHarvestedBiomass - initialBiomass;
    const area = toFiniteNumber(pond.pondArea || pond.area);
    const finalHarvestDates = getFinalHarvestDatesForPond(pond, finalByPondId, finalByPondCycleId);
    const hasFinalHarvest = Boolean(harvest && harvest.finalBiomass > 0);
    const finalHarvestMbw = harvest && harvest.finalPopulation > 0
      ? (harvest.finalBiomass * 1000) / harvest.finalPopulation
      : 0;
    const averageHarvestMbw = harvest && harvest.weightedHarvestBiomass > 0
      ? harvest.weightedHarvestMbw / harvest.weightedHarvestBiomass
      : 0;
    const actualFcr = biomassGain > 0 ? samplingSummary.totalFeedConsumed / biomassGain : 0;

    harvestedBiomass += pondHarvestedBiomass;
    harvestedPopulation += pondHarvestedPopulation;
    initialPopulation += pondInitialPopulation;
    totalArea += area;
    weightedAverageHarvestMbw += averageHarvestMbw * pondHarvestedBiomass;
    if (hasFinalHarvest && actualFcr > 0) {
      fcrBiomassGain += pondHarvestedBiomass - ((pondInitialPopulation * pondInitialWeight) / 1000);
      fcrFeedUsed += samplingSummary.totalFeedConsumed;
    }

    return {
      id: pond.id,
      pondName: pond.pondName,
      supplier: pond.plSupplier || pond.supplier || 'N/A',
      status: pond.cycleStatus === 'ended' ? 'ended' as const : 'active' as const,
      stockingDate: pond.cycleStartedAt || pond.docStart || undefined,
      endedAt: finalHarvestDates.at(-1) || pond.cycleEndedAt,
      doc: getPondCurrentDoc(
        {
          docStart: pond.docStart,
          baselineDate: pond.baselineDate,
          baselineDoc: pond.baselineDoc,
          finalHarvestDates,
        },
        timeZone,
        operationalDateKey,
      ),
      area,
      initialPopulation: pondInitialPopulation,
      initialWeight: pondInitialWeight,
      latestMbw: samplingSummary.latestMbw,
      previousMbw: samplingSummary.previousMbw,
      mbwTrend: samplingSummary.mbwTrend,
      totalFeedUsed: samplingSummary.totalFeedConsumed,
      harvestedBiomass: pondHarvestedBiomass,
      harvestedPopulation: pondHarvestedPopulation,
      finalHarvestMbw,
      averageHarvestMbw,
      productivityKgPerHa: area > 0 ? pondHarvestedBiomass / (area / 10_000) : 0,
      actualSurvivalRate: pondInitialPopulation > 0 ? (pondHarvestedPopulation / pondInitialPopulation) * 100 : 0,
      actualFcr,
      hasFinalHarvest,
      closureReason: pond.cycleEndReason,
      isNonHarvestClosure: ['disease', 'reset', 'other'].includes(pond.cycleEndReason || ''),
    };
  });

  const averageHarvestMbw = harvestedBiomass > 0
    ? weightedAverageHarvestMbw / harvestedBiomass
    : 0;
  const costs = {
    feed: feedCost,
    additives: additiveCost,
    maintenance: maintenanceCost,
    manualExpenses,
    total: feedCost + additiveCost + maintenanceCost + manualExpenses,
  };
  const grossProfit = harvestRevenue - costs.total;
  const notes: WebCycleReport['notes'] = [];
  if (cyclePonds.length === 0) notes.push({ severity: 'warning', key: 'noPonds', message: 'No pond documents were found for this cycle.' });
  if (matchedHarvestRecords.length === 0) notes.push({ severity: 'warning', key: 'noHarvestRecords', message: 'No harvest records are linked to this cycle yet.' });
  if (hasMissingFeedCost) notes.push({ severity: 'warning', key: 'missingFeedCost', message: 'Some feed usage records do not have a saved cost.' });
  if (hasMissingAdditiveCost) notes.push({ severity: 'warning', key: 'missingAdditiveCost', message: 'Some additive usage records do not have a saved cost.' });
  noMbwPondNames.forEach((pondName) => {
    notes.push({ severity: 'info', key: 'noMbwSampling', pondName, message: `${pondName} has no MBW sampling records.` });
  });
  if (assets.some(asset => (asset.maintenanceHistory || []).length > 0)) notes.push({ severity: 'info', key: 'maintenancePosting', message: 'Maintenance is counted from Finance entries only. Check that each asset maintenance cost has been posted once in Finance; asset-register amounts are not added again.' });
  if (cycle.status !== 'closed') notes.push({ severity: 'info', key: 'cycleNotClosed', message: 'This cycle is not closed yet. Final profitability may still change.' });

  const result: WebCycleReport = {
    cycle: selectedIds ? { ...cycle, stockingStartDate: cyclePonds.map(pond => pond.cycleStartedAt || pond.docStart).filter(Boolean).sort()[0] || cycle.stockingStartDate, stockingEndDate: undefined, closedAt: cyclePonds.length && cyclePonds.every(pond => pond.cycleStatus === 'ended') ? reportPonds.map(pond => pond.endedAt).filter(Boolean).sort().at(-1) : undefined } : cycle,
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
      actualFcr: fcrBiomassGain > 0 ? fcrFeedUsed / fcrBiomassGain : 0,
      sampledPondCount,
      samplingCoverage: reportPonds.length > 0 ? (sampledPondCount / reportPonds.length) * 100 : 0,
      waterQualityPondCount,
      waterQualityRecordCount,
    },
  };

  if (includeComparison && !selectedIds) {
    const previousCycle = getPreviousEnterpriseCycleForSameBlocks(cycle, cycles, ponds);
    const previousReport = previousCycle ? buildWebCycleReport({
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
