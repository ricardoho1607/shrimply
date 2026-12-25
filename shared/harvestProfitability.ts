import { isCycleOperatingExpense } from './reportingIntegrity';
import { differenceInFarmCalendarDays, normalizeFarmDateKey } from './farmDate';
import {
  daysToTargetMbwWithTapering,
  projectMbwWithTapering,
  calculatePondMetricsWithHarvest,
  getSamplingMbw,
  isBaselineSampling,
  type SharedPond,
  type PondMetricsWithHarvest,
} from './pondCalculations';
import { isInventoryTransfer, isRecordedInventoryReturn, monetaryValue } from './financeIntegrity';
import { hasValidExpenseAllocations, normalizeProductionExpenseCategory, requiresProductionAllocation, type ExpenseAllocationLink } from './financeExpenseAllocation';

export type HarvestDecision = 'harvest_now' | 'keep_growing' | 'review_data';

export interface ProfitabilityPond {
  id: string;
  name?: string | null;
  pondCycleId?: string | null;
  cycleId?: string | null;
  cycleStartedAt?: string | null;
  docStart?: string | null;
  cycleEndedAt?: string | null;
  cycleStatus?: 'active' | 'ended' | string | null;
}

export interface AllocatableCostRecord {
  id: string;
  date: string;
  amount: number;
  pondId?: string | null;
  pondCycleId?: string | null;
  cycleId?: string | null;
  pondAllocations?: ExpenseAllocationLink[];
  allocationMethod?: string | null;
  source: 'expense' | 'feed_usage' | 'additive_usage' | 'maintenance' | 'other';
}

export interface ExpenseCostLike {
  voided?: boolean;
  isVoid?: boolean;
  id: string;
  date?: string | null;
  amount?: number | string | null;
  category?: string | null;
  reference?: string | null;
  linkedInventory?: string | null;
  pondId?: string | null;
  pondCycleId?: string | null;
  cycleId?: string | null;
  pondAllocations?: ExpenseAllocationLink[];
  allocationMethod?: string | null;
}

export interface InventoryUsageCostLike {
  source?: string;
  type?: string;
  kind?: string;
  feedRecordId?: string;
  id?: string | null;
  date?: string | null;
  quantity?: number | string | null;
  unitPrice?: number | string | null;
  totalCost?: number | string | null;
  pondId?: string | null;
  pondCycleId?: string | null;
  cycleId?: string | null;
}

export interface PondCostAllocation {
  allocatedAmount: number;
  directAmount: number;
  sharedAmount: number;
  unallocatedAmount: number;
  includedRecordIds: string[];
  excludedInventoryPurchaseIds: string[];
}

export interface InventoryItemWithUsage {
  id: string;
  usageHistory?: InventoryUsageCostLike[] | null;
}

export interface MortalityRateRecordLike {
  date?: string | null;
  observationType?: 'estimated_total' | 'observed_recovered' | 'none_observed' | string | null;
  count?: number | string | null;
}

export interface PondProfitabilityCostSnapshot {
  recordedFeedCostSubtotal: number | null;
  feedCostCompleteness: 'complete' | 'partial' | 'unavailable';
  costsToDate: HarvestCostTotals;
  feedUnitCostPerKg: number | null;
  projectedDailyAdditiveCost: number | null;
  projectedDailyGeneralExpense: number | null;
  excludedInventoryPurchaseIds: string[];
  warnings: string[];
}

export interface PriceTier {
  sizeCountPerKg: number;
  pricePerKg: number;
}

export interface DailyFeedTotal {
  date: string;
  quantityKg: number;
}

export interface HarvestCostTotals {
  feed: number | null;
  additives: number | null;
  generalExpenses: number | null;
  other: number | null;
}

export interface HarvestProfitabilityScenario {
  kind: 'today' | 'target' | 'horizon';
  targetSizeCountPerKg: number;
  targetMbwG: number;
  daysFromNow: number;
  projectedPopulation: number;
  projectedSurvivalRatePercent: number;
  projectedBiomassKg: number;
  pricePerKg: number | null;
  revenue: number | null;
  futureFeedKg: number | null;
  impliedIncrementalFcr: number | null;
  futureCosts: HarvestCostTotals;
  totalCosts: HarvestCostTotals;
  operatingProfit: number | null;
  incrementalProfitVsToday: number | null;
}

export interface HarvestProfitabilityInput {
  currentPopulation: number;
  initialPopulation?: number | null;
  currentMbwG: number;
  currentSurvivalRatePercent?: number | null;
  adgGPerDay: number;
  historicalFcr?: number | null;
  dailyMortalityRatePercent?: number | null;
  fallbackDailyMortalityRatePercent?: number | null;
  recentDailyFeedTotals: DailyFeedTotal[];
  feedUnitCostPerKg: number | null;
  flatPricePerKg?: number | null;
  priceLadder: PriceTier[];
  costsToDate: HarvestCostTotals;
  projectedDailyAdditiveCost: number | null;
  projectedDailyGeneralExpense: number | null;
  projectedDailyOtherCost?: number | null;
  targetMbwG?: number | null;
  targetSizeCountPerKg?: number | null;
  hasValidSamplingMbw?: boolean;
  exactDaysFromNow?: number | null;
  maxProjectionDays?: number;
  timeZone?: string;
  now?: Date;
}

export interface HarvestProfitabilityResult {
  decision: HarvestDecision;
  decisionReason: string;
  currentSizeCountPerKg: number;
  currentPricePerKg: number | null;
  feedDailyIncreaseRatePercent: number;
  dailyMortalityRatePercent: number;
  today: HarvestProfitabilityScenario;
  targets: HarvestProfitabilityScenario[];
  bestScenario: HarvestProfitabilityScenario;
  warnings: string[];
}

const round = (value: number, decimals = 2): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const finite = (value: unknown): number | null => monetaryValue(value);

const nonNegative = (value: unknown): number => Math.max(0, finite(value) ?? 0);

const sumCosts = (costs: HarvestCostTotals): number | null =>
  Object.values(costs).some((value) => value === null || value === undefined)
    ? null
    : costs.feed! + costs.additives! + costs.generalExpenses! + costs.other!;

const addCost = (left: number | null, right: number | null): number | null =>
  left === null || right === null ? null : round(left + right);

const addCosts = (left: HarvestCostTotals, right: HarvestCostTotals): HarvestCostTotals => ({
  feed: addCost(left.feed, right.feed),
  additives: addCost(left.additives, right.additives),
  generalExpenses: addCost(left.generalExpenses, right.generalExpenses),
  other: addCost(left.other, right.other),
});

const validDate = (value: string | null | undefined, timeZone?: string): string | null =>
  normalizeFarmDateKey(value, timeZone);

export const isInventoryPurchaseExpense = (expense: ExpenseCostLike): boolean =>
  Boolean(
    expense.reference?.startsWith('INVENTORY-') ||
    expense.linkedInventory?.trim() ||
    String(expense.category || '').toLowerCase().includes('feed purchase')
  );

export const expenseToCostRecord = (expense: ExpenseCostLike, timeZone?: string): AllocatableCostRecord | null => {
  if (expense.voided === true || expense.isVoid === true || isInventoryPurchaseExpense(expense) || !isCycleOperatingExpense(expense)) return null;
  const date = validDate(expense.date, timeZone);
  const amount = finite(expense.amount);
  if (!date || amount === null || amount < 0) return null;

  return {
    id: expense.id,
    date,
    amount,
    pondId: expense.pondId,
    pondCycleId: expense.pondCycleId,
    cycleId: expense.cycleId,
    pondAllocations: expense.pondAllocations,
    allocationMethod: expense.allocationMethod,
    source: 'expense',
  };
};

export const inventoryUsageToCostRecord = (
  usage: InventoryUsageCostLike,
  source: 'feed_usage' | 'additive_usage',
  fallbackId: string,
  timeZone?: string,
): AllocatableCostRecord | null => {
  if (isInventoryTransfer(usage) || (usage as any).voided === true || (usage as any).isVoid === true) return null;
  const date = validDate(usage.date, timeZone);
  const quantity = finite(usage.quantity);
  const savedCost = finite(usage.totalCost);
  const unitPrice = finite(usage.unitPrice);
  const amount = savedCost !== null
    ? savedCost
    : quantity !== null && unitPrice !== null
      ? quantity * unitPrice
      : null;
  if (!date || amount === null || (amount < 0 && !isRecordedInventoryReturn(usage))) return null;

  return {
    id: usage.id || fallbackId,
    date,
    amount,
    pondId: usage.pondId,
    pondCycleId: usage.pondCycleId,
    cycleId: usage.cycleId,
    source,
  };
};

export const isPondActiveOnDate = (
  pond: ProfitabilityPond,
  dateInput: string,
  timeZone?: string,
): boolean => {
  const date = validDate(dateInput, timeZone);
  const start = validDate(pond.cycleStartedAt || pond.docStart, timeZone);
  const end = validDate(pond.cycleEndedAt, timeZone);
  if (!date) return false;
  if (start && date < start) return false;
  if (end && date > end) return false;
  if (!end && pond.cycleStatus === 'ended') return false;
  return true;
};

const recordDirectlyMatchesPond = (
  record: Pick<AllocatableCostRecord, 'pondId' | 'pondCycleId' | 'cycleId'>,
  pond: ProfitabilityPond,
): boolean => {
  if (record.pondCycleId) return Boolean(pond.pondCycleId) && record.pondCycleId === pond.pondCycleId;
  if (!record.pondId || record.pondId !== pond.id) return false;
  return !record.cycleId || !pond.cycleId || record.cycleId === pond.cycleId;
};

interface SharedPondWindowGroup {
  start: string | null;
  end: string | null;
  count: number;
  includesTarget: boolean;
}

interface SharedEligibilityResult {
  count: number;
  includesTarget: boolean;
}

interface PondAllocationContext {
  pond: ProfitabilityPond;
  normalizedStart: string | null;
  normalizedEnd: string | null;
  resolveDate: (value: string | null | undefined) => string | null;
  getSharedEligibility: (dateInput: string, cycleId?: string | null) => SharedEligibilityResult;
}

const createPondAllocationContext = ({
  pond,
  ponds,
  startDate,
  endDate,
  timeZone,
}: {
  pond: ProfitabilityPond;
  ponds: ProfitabilityPond[];
  startDate?: string | null;
  endDate?: string | null;
  timeZone?: string;
}): PondAllocationContext => {
  const dateCache = new Map<string, string | null>();
  const resolveDate = (value: string | null | undefined): string | null => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string') {
      const cached = dateCache.get(value);
      if (cached !== undefined) return cached;
      const normalized = validDate(value, timeZone);
      dateCache.set(value, normalized);
      return normalized;
    }
    return validDate(value, timeZone);
  };

  let allGroups: SharedPondWindowGroup[] | null = null;
  let groupsByCycleId: Map<string, SharedPondWindowGroup[]> | null = null;
  const sharedCache = new Map<string, SharedEligibilityResult>();

  const ensureSharedIndex = () => {
    if (allGroups !== null) return;
    const allGroupMap = new Map<string, SharedPondWindowGroup>();
    const cycleGroupMaps = new Map<string, Map<string, SharedPondWindowGroup>>();

    const addToGroupMap = (
      map: Map<string, SharedPondWindowGroup>,
      windowKey: string,
      start: string | null,
      end: string | null,
      matchesTarget: boolean,
    ) => {
      const existing = map.get(windowKey);
      if (existing) {
        existing.count += 1;
        if (matchesTarget) existing.includesTarget = true;
      } else {
        map.set(windowKey, { start, end, count: 1, includesTarget: matchesTarget });
      }
    };

    for (let i = 0; i < ponds.length; i += 1) {
      const candidate = ponds[i];
      const end = resolveDate(candidate.cycleEndedAt);
      if (!end && candidate.cycleStatus === 'ended') continue;
      const start = resolveDate(candidate.cycleStartedAt || candidate.docStart);
      const matchesTarget = candidate.id === pond.id && (
        !pond.pondCycleId || !candidate.pondCycleId || candidate.pondCycleId === pond.pondCycleId
      );
      const windowKey = `${start || ''}\0${end || ''}`;
      addToGroupMap(allGroupMap, windowKey, start, end, matchesTarget);
      if (candidate.cycleId) {
        let cycleMap = cycleGroupMaps.get(candidate.cycleId);
        if (!cycleMap) {
          cycleMap = new Map<string, SharedPondWindowGroup>();
          cycleGroupMaps.set(candidate.cycleId, cycleMap);
        }
        addToGroupMap(cycleMap, windowKey, start, end, matchesTarget);
      }
    }

    allGroups = Array.from(allGroupMap.values());
    groupsByCycleId = new Map<string, SharedPondWindowGroup[]>();
    cycleGroupMaps.forEach((map, cycleId) => {
      groupsByCycleId!.set(cycleId, Array.from(map.values()));
    });
  };

  const getSharedEligibility = (dateInput: string, cycleId?: string | null): SharedEligibilityResult => {
    const cycleKey = cycleId || '';
    const isStringInput = typeof dateInput === 'string';
    const rawCacheKey = isStringInput ? `${dateInput}\0${cycleKey}` : null;
    if (rawCacheKey !== null) {
      const cached = sharedCache.get(rawCacheKey);
      if (cached) return cached;
    }

    const date = resolveDate(dateInput);
    if (!date) {
      const empty: SharedEligibilityResult = { count: 0, includesTarget: false };
      if (rawCacheKey !== null) sharedCache.set(rawCacheKey, empty);
      return empty;
    }

    const normalizedCacheKey = `${date}\0${cycleKey}`;
    const normalizedCached = sharedCache.get(normalizedCacheKey);
    if (normalizedCached) {
      if (rawCacheKey !== null && rawCacheKey !== normalizedCacheKey) {
        sharedCache.set(rawCacheKey, normalizedCached);
      }
      return normalizedCached;
    }

    ensureSharedIndex();
    const groups = cycleKey ? groupsByCycleId!.get(cycleKey) : allGroups!;
    let count = 0;
    let includesTarget = false;
    if (groups) {
      for (let i = 0; i < groups.length; i += 1) {
        const group = groups[i];
        if (group.start && date < group.start) continue;
        if (group.end && date > group.end) continue;
        count += group.count;
        if (group.includesTarget) includesTarget = true;
      }
    }
    const result: SharedEligibilityResult = { count, includesTarget };
    sharedCache.set(normalizedCacheKey, result);
    if (rawCacheKey !== null && rawCacheKey !== normalizedCacheKey) {
      sharedCache.set(rawCacheKey, result);
    }
    return result;
  };

  return {
    pond,
    normalizedStart: resolveDate(startDate),
    normalizedEnd: resolveDate(endDate),
    resolveDate,
    getSharedEligibility,
  };
};

interface CostAccumulator {
  directAmount: number;
  sharedAmount: number;
  unallocatedAmount: number;
  includedCount: number;
  includedRecordIds?: string[];
}

const createCostAccumulator = (trackIds: boolean): CostAccumulator => ({
  directAmount: 0,
  sharedAmount: 0,
  unallocatedAmount: 0,
  includedCount: 0,
  includedRecordIds: trackIds ? [] : undefined,
});

const allocateRecordInto = (
  acc: CostAccumulator,
  record: AllocatableCostRecord,
  ctx: PondAllocationContext,
): void => {
  if (ctx.normalizedStart && record.date < ctx.normalizedStart) return;
  if (ctx.normalizedEnd && record.date > ctx.normalizedEnd) return;

  // Explicit invoice shares are historical records, even after the farm's active pond set changes.
  if (record.pondAllocations?.length || requiresProductionAllocation(record)) {
    if (!hasValidExpenseAllocations(record)) {
      acc.unallocatedAmount += record.amount;
      return;
    }
    const allocation = record.pondAllocations?.find(row => row.pondCycleId
      ? row.pondCycleId === (ctx.pond.pondCycleId || ctx.pond.id)
      : row.pondId === ctx.pond.id && (!row.cycleId || row.cycleId === ctx.pond.cycleId));
    if (allocation) {
      acc.directAmount += Number(allocation.amount);
      acc.includedCount += 1;
      acc.includedRecordIds?.push(record.id);
    }
    return;
  }

  if (record.pondId || record.pondCycleId) {
    if (recordDirectlyMatchesPond(record, ctx.pond)) {
      acc.directAmount += record.amount;
      acc.includedCount += 1;
      acc.includedRecordIds?.push(record.id);
    }
    return;
  }

  const shared = ctx.getSharedEligibility(record.date, record.cycleId);
  if (shared.count === 0) {
    acc.unallocatedAmount += record.amount;
    return;
  }
  if (shared.includesTarget) {
    acc.sharedAmount += record.amount / shared.count;
    acc.includedCount += 1;
    acc.includedRecordIds?.push(record.id);
  }
};

export const allocateCostsToPond = ({
  pond,
  ponds,
  records,
  startDate,
  endDate,
  excludedInventoryPurchaseIds = [],
  timeZone,
}: {
  pond: ProfitabilityPond;
  ponds: ProfitabilityPond[];
  records: AllocatableCostRecord[];
  startDate?: string | null;
  endDate?: string | null;
  excludedInventoryPurchaseIds?: string[];
  timeZone?: string;
}): PondCostAllocation => {
  const ctx = createPondAllocationContext({ pond, ponds, startDate, endDate, timeZone });
  const acc = createCostAccumulator(true);
  for (let i = 0; i < records.length; i += 1) {
    allocateRecordInto(acc, records[i], ctx);
  }

  return {
    allocatedAmount: round(acc.directAmount + acc.sharedAmount),
    directAmount: round(acc.directAmount),
    sharedAmount: round(acc.sharedAmount),
    unallocatedAmount: round(acc.unallocatedAmount),
    includedRecordIds: acc.includedRecordIds!,
    excludedInventoryPurchaseIds,
  };
};

interface UsageCostSummary {
  allocatedAmount: number;
  unallocatedAmount: number;
  hasIncludedCostRecord: boolean;
  quantityAllocatedAmount: number;
  hasUnpricedUsage: boolean;
  hasMissingQuantity: boolean;
}

const accumulateInventoryUsage = (
  items: InventoryItemWithUsage[],
  ctx: PondAllocationContext,
  trackQuantityAndMissingQuantity: boolean,
): UsageCostSummary => {
  const { pond, normalizedStart, normalizedEnd, resolveDate, getSharedEligibility } = ctx;
  let directCost = 0;
  let sharedCost = 0;
  let unallocatedCost = 0;
  let hasIncludedCostRecord = false;
  let directQuantity = 0;
  let sharedQuantity = 0;
  let directUnpricedGap = 0;
  let sharedUnpricedGap = 0;
  let directMissingQtyGap = 0;
  let sharedMissingQtyGap = 0;

  for (let i = 0; i < items.length; i += 1) {
    const history = items[i].usageHistory;
    if (!history || history.length === 0) continue;
    for (let j = 0; j < history.length; j += 1) {
      const usage = history[j];
      const isDirect = Boolean(usage.pondId || usage.pondCycleId);
      if (isDirect && !recordDirectlyMatchesPond(usage, pond)) continue;
      if (isInventoryTransfer(usage) || (usage as any).voided === true || (usage as any).isVoid === true) continue;

      const date = resolveDate(usage.date);
      if (!date) continue;
      if (normalizedStart && date < normalizedStart) continue;
      if (normalizedEnd && date > normalizedEnd) continue;

      const quantity = finite(usage.quantity);
      const savedCost = finite(usage.totalCost);
      const unitPrice = finite(usage.unitPrice);
      const pricedAmount = savedCost !== null
        ? savedCost
        : quantity !== null && unitPrice !== null
          ? quantity * unitPrice
          : null;
      const isReturn = isRecordedInventoryReturn(usage);
      const hasPricedCost = pricedAmount !== null && (pricedAmount >= 0 || isReturn);
      const hasValidQuantity = quantity !== null && (quantity > 0 || (quantity < 0 && isReturn));
      const isTruthyVoid = Boolean((usage as any).voided || (usage as any).isVoid);
      const isUnpricedGap = !isTruthyVoid && !hasPricedCost && quantity !== 0;
      const isMissingQtyGap = trackQuantityAndMissingQuantity && !isTruthyVoid && hasPricedCost && !hasValidQuantity && pricedAmount !== 0;

      if (isDirect) {
        if (hasPricedCost) {
          directCost += pricedAmount!;
          hasIncludedCostRecord = true;
        }
        if (trackQuantityAndMissingQuantity && hasValidQuantity) {
          directQuantity += quantity!;
        }
        if (isUnpricedGap) {
          directUnpricedGap += 1;
        }
        if (isMissingQtyGap) {
          directMissingQtyGap += 1;
        }
      } else {
        const shared = getSharedEligibility(date, usage.cycleId);
        if (shared.count === 0) {
          if (hasPricedCost) {
            unallocatedCost += pricedAmount!;
          }
        } else if (shared.includesTarget) {
          const shareFactor = 1 / shared.count;
          if (hasPricedCost) {
            sharedCost += pricedAmount! / shared.count;
            hasIncludedCostRecord = true;
          }
          if (trackQuantityAndMissingQuantity && hasValidQuantity) {
            sharedQuantity += quantity! / shared.count;
          }
          if (isUnpricedGap) {
            sharedUnpricedGap += shareFactor;
          }
          if (isMissingQtyGap) {
            sharedMissingQtyGap += shareFactor;
          }
        }
      }
    }
  }

  return {
    allocatedAmount: round(directCost + sharedCost),
    unallocatedAmount: round(unallocatedCost),
    hasIncludedCostRecord,
    quantityAllocatedAmount: round(directQuantity + sharedQuantity),
    hasUnpricedUsage: round(directUnpricedGap + sharedUnpricedGap) > 0,
    hasMissingQuantity: round(directMissingQtyGap + sharedMissingQtyGap) > 0,
  };
};

export const buildPondProfitabilityCostSnapshot = ({
  pond,
  ponds,
  feeds,
  additives,
  expenses,
  startDate,
  endDate,
  timeZone,
}: {
  pond: ProfitabilityPond;
  ponds: ProfitabilityPond[];
  feeds: InventoryItemWithUsage[];
  additives: InventoryItemWithUsage[];
  expenses: ExpenseCostLike[];
  startDate: string;
  endDate: string;
  timeZone?: string;
}): PondProfitabilityCostSnapshot => {
  const ctx = createPondAllocationContext({ pond, ponds, startDate, endDate, timeZone });
  const excludedInventoryPurchaseIds: string[] = [];
  const expenseAcc = createCostAccumulator(false);
  const plAcc = createCostAccumulator(false);
  const missingExpenseAcc = createCostAccumulator(false);

  for (let i = 0; i < expenses.length; i += 1) {
    const expense = expenses[i];
    if (isInventoryPurchaseExpense(expense)) {
      excludedInventoryPurchaseIds.push(expense.id);
      continue;
    }
    if (expense.voided === true || expense.isVoid === true || !isCycleOperatingExpense(expense)) continue;

    const amount = finite(expense.amount);
    if (amount === null || amount < 0) {
      if (expense.voided || expense.isVoid) continue;
      const isDirect = Boolean(expense.pondId || expense.pondCycleId);
      if (isDirect && !recordDirectlyMatchesPond(expense, pond)) continue;
      const date = ctx.resolveDate(expense.date);
      if (!date) continue;
      allocateRecordInto(missingExpenseAcc, {
        id: expense.id,
        date,
        amount: 1,
        pondId: expense.pondId,
        pondCycleId: expense.pondCycleId,
        cycleId: expense.cycleId,
        source: 'expense',
      }, ctx);
      continue;
    }

    const hasExplicitAllocation = Boolean(expense.pondAllocations?.length || requiresProductionAllocation(expense));
    if (!hasExplicitAllocation && (expense.pondId || expense.pondCycleId) && !recordDirectlyMatchesPond(expense, pond)) {
      continue;
    }

    const date = ctx.resolveDate(expense.date);
    if (!date) continue;

    const targetAcc = normalizeProductionExpenseCategory(expense.category || '') === 'Seed / PL' ? plAcc : expenseAcc;
    allocateRecordInto(targetAcc, {
      id: expense.id,
      date,
      amount,
      pondId: expense.pondId,
      pondCycleId: expense.pondCycleId,
      cycleId: expense.cycleId,
      pondAllocations: expense.pondAllocations,
      allocationMethod: expense.allocationMethod,
      source: 'expense',
    }, ctx);
  }

  const expenseAllocatedAmount = round(expenseAcc.directAmount + expenseAcc.sharedAmount);
  const expenseUnallocatedAmount = round(expenseAcc.unallocatedAmount);
  const plAllocatedAmount = round(plAcc.directAmount + plAcc.sharedAmount);
  const plUnallocatedAmount = round(plAcc.unallocatedAmount);
  const hasMissingExpenseAmounts = round(missingExpenseAcc.directAmount + missingExpenseAcc.sharedAmount) > 0;

  // Allocate missing valuations with the same cycle/pond rules as priced rows.
  // A known subtotal is evidence, never a complete cost or unit-price denominator.
  const feedSummary = accumulateInventoryUsage(feeds, ctx, true);
  const additiveSummary = accumulateInventoryUsage(additives, ctx, false);

  const elapsedDays = Math.max(1, differenceInFarmCalendarDays(endDate, startDate) + 1);
  const warnings: string[] = [];
  if (feedSummary.allocatedAmount > 0 && feedSummary.quantityAllocatedAmount <= 0) {
    warnings.push('Consumed feed cost exists, but its allocated quantity is missing.');
  }
  if (feedSummary.quantityAllocatedAmount > 0 && !feedSummary.hasIncludedCostRecord) {
    warnings.push('Consumed feed quantity exists, but its allocated cost is missing.');
  }
  if (expenseUnallocatedAmount > 0 || additiveSummary.unallocatedAmount > 0 || plUnallocatedAmount > 0) {
    warnings.push('Some costs could not be allocated. Review saved pond shares and the ponds active on the record date.');
  }
  if (excludedInventoryPurchaseIds.length > 0) {
    warnings.push('Inventory stock-in purchases were excluded; only consumed feed and additive usage is counted.');
  }

  if (feedSummary.hasUnpricedUsage) warnings.push('Consumed feed includes unpriced usage; complete feed cost and unit cost are unavailable.');
  if (additiveSummary.hasUnpricedUsage) warnings.push('Consumed additives include unpriced usage; complete additive cost is unavailable.');
  if (feedSummary.hasMissingQuantity) warnings.push('Some priced feed usage has no quantity; unit cost is unavailable.');
  if (hasMissingExpenseAmounts) warnings.push('Some operating-expense amounts are missing; complete operating cost is unavailable.');

  const hasRecordedFeedCost = feedSummary.hasIncludedCostRecord;
  const calculatedFeedUnitCost = feedSummary.quantityAllocatedAmount > 0 && hasRecordedFeedCost && !feedSummary.hasUnpricedUsage && !feedSummary.hasMissingQuantity
    ? round(feedSummary.allocatedAmount / feedSummary.quantityAllocatedAmount, 4)
    : null;

  const incurredFeedCost = hasRecordedFeedCost && !feedSummary.hasUnpricedUsage ? feedSummary.allocatedAmount : null;
  const incurredAdditiveCost = additiveSummary.hasIncludedCostRecord && !additiveSummary.hasUnpricedUsage ? additiveSummary.allocatedAmount : null;
  const incurredGeneralExpense = expenseAcc.includedCount > 0 && !hasMissingExpenseAmounts ? expenseAllocatedAmount : null;
  if (incurredAdditiveCost === null) warnings.push('Recorded additive costs are unavailable for this pond and period.');
  if (incurredGeneralExpense === null) warnings.push('Recorded operating expenses are unavailable for this pond and period.');
  if (feedSummary.quantityAllocatedAmount > 0 && !hasRecordedFeedCost) {
    warnings.push('Feed consumption is recorded without a supported cost value.');
  }

  return {
    costsToDate: {
      feed: incurredFeedCost,
      additives: incurredAdditiveCost,
      generalExpenses: incurredGeneralExpense,
      // Seed is incurred once at stocking, rather than extrapolated as a daily operating cost.
      other: plAllocatedAmount,
    },
    recordedFeedCostSubtotal: hasRecordedFeedCost ? feedSummary.allocatedAmount : null,
    feedCostCompleteness: feedSummary.hasUnpricedUsage ? 'partial' : hasRecordedFeedCost ? 'complete' : 'unavailable',
    feedUnitCostPerKg: calculatedFeedUnitCost,
    projectedDailyAdditiveCost: incurredAdditiveCost === null ? null : round(incurredAdditiveCost / elapsedDays),
    projectedDailyGeneralExpense: incurredGeneralExpense === null ? null : round(incurredGeneralExpense / elapsedDays),
    excludedInventoryPurchaseIds,
    warnings,
  };
};

export const calculateRecordedDailyMortalityRate = ({
  records,
  currentPopulation,
  now = new Date(),
  lookbackDays = 7,
  timeZone,
}: {
  records: MortalityRateRecordLike[];
  currentPopulation: number;
  now?: Date;
  lookbackDays?: number;
  timeZone?: string;
}): { dailyRatePercent: number; recordedDays: number; estimatedDeaths: number } => {
  const today = normalizeFarmDateKey(now, timeZone);
  if (!today || currentPopulation <= 0) return { dailyRatePercent: 0, recordedDays: 0, estimatedDeaths: 0 };
  const dailyCounts = new Map<string, number>();
  records.forEach((record) => {
    const date = validDate(record.date, timeZone);
    if (!date) return;
    const age = differenceInFarmCalendarDays(today, date);
    if (age < 0 || age >= lookbackDays) return;
    const count = record.observationType === 'estimated_total' ? nonNegative(record.count) : 0;
    dailyCounts.set(date, (dailyCounts.get(date) || 0) + count);
  });
  const estimatedDeaths = Array.from(dailyCounts.values()).reduce((sum, count) => sum + count, 0);
  const recordedDays = dailyCounts.size;
  const populationBeforeRecentDeaths = currentPopulation + estimatedDeaths;
  const dailyRatePercent = recordedDays > 0 && populationBeforeRecentDeaths > 0
    ? (estimatedDeaths / populationBeforeRecentDeaths / recordedDays) * 100
    : 0;
  return {
    dailyRatePercent: round(dailyRatePercent, 4),
    recordedDays,
    estimatedDeaths: round(estimatedDeaths, 0),
  };
};

export const buildDailyFeedTotalsForPond = (
  feeds: InventoryItemWithUsage[],
  pondId: string,
  timeZone?: string,
): DailyFeedTotal[] => {
  const totals = new Map<string, number>();
  feeds.forEach((feed) => {
    (feed.usageHistory || []).forEach((usage) => {
      if (usage.pondId !== pondId) return;
      if (isInventoryTransfer(usage)) return;
      if ((usage as any).voided === true || (usage as any).isVoid === true) return;
      const date = validDate(usage.date, timeZone);
      const quantity = finite(usage.quantity);
      if (!date || quantity === null || quantity === 0) return;
      totals.set(date, (totals.get(date) || 0) + quantity);
    });
  });
  return Array.from(totals, ([date, quantityKg]) => ({ date, quantityKg: round(Math.max(0, quantityKg), 3) }))
    .filter((entry) => entry.quantityKg > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
};

const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

export const calculateDailyFeedIncreaseRate = (
  totals: DailyFeedTotal[],
  timeZone?: string,
  now: Date = new Date(),
): number => {
  const today = normalizeFarmDateKey(now, timeZone);
  if (!today) return 0;
  const recent = totals
    .map((entry) => ({
      date: validDate(entry.date, timeZone),
      quantityKg: nonNegative(entry.quantityKg),
    }))
    .filter((entry): entry is { date: string; quantityKg: number } => Boolean(entry.date) && entry.quantityKg > 0)
    .filter((entry) => {
      const age = differenceInFarmCalendarDays(today, entry.date);
      return age >= 0 && age <= 7;
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-5);

  const dailyRates: number[] = [];
  for (let index = 1; index < recent.length; index += 1) {
    const previous = recent[index - 1];
    const current = recent[index];
    const days = differenceInFarmCalendarDays(current.date, previous.date);
    if (days <= 0 || previous.quantityKg <= 0) continue;
    const dailyRate = (current.quantityKg / previous.quantityKg) ** (1 / days) - 1;
    if (Number.isFinite(dailyRate)) dailyRates.push(Math.min(0.25, Math.max(-0.25, dailyRate)));
  }

  return round(median(dailyRates), 4);
};

const projectFeedKg = (startingDailyFeedKg: number, dailyRate: number, days: number): number => {
  let total = 0;
  let dailyFeed = Math.max(0, startingDailyFeedKg);
  for (let day = 0; day < days; day += 1) {
    dailyFeed = Math.max(0, dailyFeed * (1 + dailyRate));
    total += dailyFeed;
  }
  return round(total, 3);
};

const normalizePriceLadder = (tiers: PriceTier[]): PriceTier[] => {
  const bySize = new Map<number, number>();
  tiers.forEach((tier) => {
    const size = finite(tier.sizeCountPerKg);
    const price = finite(tier.pricePerKg);
    if (size === null || price === null || size < 20 || size > 300 || price <= 0) return;
    bySize.set(round(size, 1), price);
  });
  return Array.from(bySize, ([sizeCountPerKg, pricePerKg]) => ({ sizeCountPerKg, pricePerKg }))
    .sort((a, b) => b.sizeCountPerKg - a.sizeCountPerKg);
};

export const resolvePriceForSize = (sizeCountPerKg: number, tiers: PriceTier[]): number | null => {
  if (tiers.length === 0 || !Number.isFinite(sizeCountPerKg) || sizeCountPerKg <= 0) return null;
  const nearest = [...tiers].sort((left, right) =>
    Math.abs(left.sizeCountPerKg - sizeCountPerKg) - Math.abs(right.sizeCountPerKg - sizeCountPerKg)
  )[0];
  return nearest && Math.abs(nearest.sizeCountPerKg - sizeCountPerKg) <= 10
    ? nearest.pricePerKg
    : null;
};

const buildScenario = ({
  kind,
  targetSizeCountPerKg,
  daysFromNow,
  input,
  dailyFeedRate,
  startingDailyFeedKg,
  mortalityRate,
  pricePerKg,
  todayProfit,
}: {
  kind: 'today' | 'target' | 'horizon';
  targetSizeCountPerKg: number;
  daysFromNow: number;
  input: HarvestProfitabilityInput;
  dailyFeedRate: number;
  startingDailyFeedKg: number;
  mortalityRate: number;
  pricePerKg: number | null;
  todayProfit: number | null;
}): HarvestProfitabilityScenario => {
  const targetMbwG = kind === 'today' ? input.currentMbwG : 1000 / targetSizeCountPerKg;
  const projectedPopulation = Math.max(0, input.currentPopulation * ((1 - mortalityRate) ** daysFromNow));
  const projectedSurvivalRatePercent = input.initialPopulation && input.initialPopulation > 0
    ? (projectedPopulation / input.initialPopulation) * 100
    : input.currentSurvivalRatePercent !== null && input.currentSurvivalRatePercent !== undefined && input.currentSurvivalRatePercent > 0
      ? input.currentSurvivalRatePercent * ((1 - mortalityRate) ** daysFromNow)
      : 0;
  const projectedBiomassKg = (projectedPopulation * targetMbwG) / 1000;
  const currentBiomassKg = (input.currentPopulation * input.currentMbwG) / 1000;
  const biomassGainKg = projectedBiomassKg - currentBiomassKg;
  const trendProjectedFeedKg = projectFeedKg(startingDailyFeedKg, dailyFeedRate, daysFromNow);
  const fcrBasedFeedKg = daysFromNow > 0 && biomassGainKg > 0 && input.historicalFcr && input.historicalFcr > 0
    ? biomassGainKg * input.historicalFcr
    : 0;
  const hasFeedProjectionBasis = startingDailyFeedKg > 0 || (input.historicalFcr !== null && input.historicalFcr !== undefined && input.historicalFcr > 0);
  const futureFeedKg = daysFromNow === 0
    ? 0
    : hasFeedProjectionBasis
      ? round(Math.max(trendProjectedFeedKg, fcrBasedFeedKg), 3)
      : null;
  const impliedIncrementalFcr = futureFeedKg !== null && daysFromNow > 0 && biomassGainKg > 0
    ? futureFeedKg / biomassGainKg
    : null;
  const futureCosts: HarvestCostTotals = {
    feed: futureFeedKg !== null && input.feedUnitCostPerKg !== null
      ? round(futureFeedKg * nonNegative(input.feedUnitCostPerKg))
      : null,
    additives: daysFromNow === 0 ? 0 : input.projectedDailyAdditiveCost === null
      ? null : round(nonNegative(input.projectedDailyAdditiveCost) * daysFromNow),
    generalExpenses: daysFromNow === 0 ? 0 : input.projectedDailyGeneralExpense === null
      ? null : round(nonNegative(input.projectedDailyGeneralExpense) * daysFromNow),
    other: daysFromNow === 0 ? 0 : input.projectedDailyOtherCost === undefined
      ? 0
      : input.projectedDailyOtherCost === null
        ? null : round(nonNegative(input.projectedDailyOtherCost) * daysFromNow),
  };
  const totalCosts = addCosts(input.costsToDate, futureCosts);
  const revenue = pricePerKg === null ? null : round(projectedBiomassKg * pricePerKg);
  const totalCostAmount = sumCosts(totalCosts);
  const operatingProfit = revenue === null || totalCostAmount === null ? null : round(revenue - totalCostAmount);

  return {
    kind,
    targetSizeCountPerKg: round(targetSizeCountPerKg, 1),
    targetMbwG: round(targetMbwG, 2),
    daysFromNow,
    projectedPopulation: round(projectedPopulation, 0),
    projectedSurvivalRatePercent: round(projectedSurvivalRatePercent, 2),
    projectedBiomassKg: round(projectedBiomassKg, 2),
    pricePerKg: pricePerKg === null ? null : round(pricePerKg),
    revenue,
    futureFeedKg,
    impliedIncrementalFcr: impliedIncrementalFcr === null ? null : round(impliedIncrementalFcr, 3),
    futureCosts,
    totalCosts,
    operatingProfit,
    incrementalProfitVsToday: operatingProfit === null || todayProfit === null
      ? null : round(operatingProfit - todayProfit),
  };
};

export const calculateHarvestProfitability = (
  input: HarvestProfitabilityInput,
): HarvestProfitabilityResult => {
  const warnings: string[] = [];
  const priceLadder = normalizePriceLadder(input.priceLadder);
  const currentPopulation = nonNegative(input.currentPopulation);
  const currentMbwG = nonNegative(input.currentMbwG);
  const currentSizeCountPerKg = currentMbwG > 0 ? 1000 / currentMbwG : 0;
  const flatPrice = finite(input.flatPricePerKg);
  const currentPricePerKg = flatPrice !== null && flatPrice > 0 ? flatPrice : resolvePriceForSize(currentSizeCountPerKg, priceLadder);
  const now = input.now ?? new Date();
  const todayDateKey = normalizeFarmDateKey(now, input.timeZone);
  const dailyFeedRate = calculateDailyFeedIncreaseRate(input.recentDailyFeedTotals, input.timeZone, now);
  const validFeedTotals = input.recentDailyFeedTotals
    .filter((entry) => {
      const date = validDate(entry.date, input.timeZone);
      if (!date || !todayDateKey || nonNegative(entry.quantityKg) <= 0) return false;
      const age = differenceInFarmCalendarDays(todayDateKey, date);
      return age >= 0 && age <= 7;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  const startingDailyFeedKg = validFeedTotals.length > 0
    ? nonNegative(validFeedTotals[validFeedTotals.length - 1].quantityKg)
    : 0;
  const mortalityRate = Math.min(0.2, Math.max(
    nonNegative(input.dailyMortalityRatePercent),
    nonNegative(input.fallbackDailyMortalityRatePercent),
  ) / 100);

  if (currentPopulation <= 0) warnings.push('Current population is missing or zero.');
  if (currentMbwG <= 0) warnings.push('Current MBW is missing or zero.');
  if (priceLadder.length === 0) warnings.push('No valid market price tiers were provided.');
  const nearestCurrentTierDistance = priceLadder.length > 0
    ? Math.min(...priceLadder.map((tier) => Math.abs(tier.sizeCountPerKg - currentSizeCountPerKg)))
    : Number.POSITIVE_INFINITY;
  if (nearestCurrentTierDistance > 10) warnings.push('A market price close to the current harvest size is missing.');
  if (input.adgGPerDay <= 0) warnings.push('ADG is missing or not positive, so future target dates cannot be estimated.');
  if (startingDailyFeedKg <= 0) warnings.push('No valid recent daily feed total is available for the feed-cost projection.');
  if (!input.historicalFcr || input.historicalFcr <= 0) warnings.push('Historical FCR is unavailable for efficiency comparison.');

  const hasMortalityInput = (input.dailyMortalityRatePercent !== null && input.dailyMortalityRatePercent !== undefined && Number.isFinite(Number(input.dailyMortalityRatePercent)))
    || (input.fallbackDailyMortalityRatePercent !== null && input.fallbackDailyMortalityRatePercent !== undefined && Number.isFinite(Number(input.fallbackDailyMortalityRatePercent)));
  if (!hasMortalityInput) {
    warnings.push('Daily mortality rate is unavailable; future biomass projection assumes zero mortality which carries biological risk.');
  }

  const todayBase = buildScenario({
    kind: 'today',
    targetSizeCountPerKg: currentSizeCountPerKg,
    daysFromNow: 0,
    input: { ...input, currentPopulation, currentMbwG },
    dailyFeedRate,
    startingDailyFeedKg,
    mortalityRate,
    pricePerKg: currentPricePerKg,
    todayProfit: 0,
  });
  const today = { ...todayBase, incrementalProfitVsToday: todayBase.operatingProfit === null ? null : 0 };
  const maxProjectionDays = Math.max(1, Math.floor(input.maxProjectionDays ?? 120));
  const targets = input.adgGPerDay > 0
    ? priceLadder
      .filter((tier) => tier.sizeCountPerKg < currentSizeCountPerKg)
      .map((tier) => {
        const targetMbwG = 1000 / tier.sizeCountPerKg;
        const daysFromNow = Math.max(1, Math.ceil(daysToTargetMbwWithTapering(
          currentMbwG,
          targetMbwG,
          input.adgGPerDay,
          Math.max(50, targetMbwG * 1.15),
        )));
        return { tier, daysFromNow };
      })
      .filter(({ daysFromNow }) => daysFromNow <= maxProjectionDays)
      .map(({ tier, daysFromNow }) => buildScenario({
        kind: 'target',
        targetSizeCountPerKg: tier.sizeCountPerKg,
        daysFromNow,
        input: { ...input, currentPopulation, currentMbwG },
        dailyFeedRate,
        startingDailyFeedKg,
        mortalityRate,
        pricePerKg: flatPrice ?? tier.pricePerKg,
        todayProfit: today.operatingProfit,
      }))
    : [];

  const explicitTargetCount = input.targetSizeCountPerKg
    ? input.targetSizeCountPerKg
    : input.targetMbwG && input.targetMbwG > 0
      ? 1000 / input.targetMbwG
      : null;
  if (explicitTargetCount !== null && explicitTargetCount < currentSizeCountPerKg && input.adgGPerDay > 0) {
    const targetMbwG = 1000 / explicitTargetCount;
    const daysFromNow = Math.max(1, Math.ceil(daysToTargetMbwWithTapering(
      currentMbwG,
      targetMbwG,
      input.adgGPerDay,
      Math.max(50, targetMbwG * 1.15),
    )));
    if (daysFromNow <= maxProjectionDays && !targets.some((t) => Math.abs(t.targetSizeCountPerKg - explicitTargetCount) < 1)) {
      const explicitPrice = flatPrice ?? resolvePriceForSize(explicitTargetCount, priceLadder);
      targets.push(buildScenario({
        kind: 'target',
        targetSizeCountPerKg: explicitTargetCount,
        daysFromNow,
        input: { ...input, currentPopulation, currentMbwG },
        dailyFeedRate,
        startingDailyFeedKg,
        mortalityRate,
        pricePerKg: explicitPrice,
        todayProfit: today.operatingProfit,
      }));
      targets.sort((a, b) => a.daysFromNow - b.daysFromNow);
    }
  }

  if (input.exactDaysFromNow && Number.isInteger(input.exactDaysFromNow) && input.exactDaysFromNow <= maxProjectionDays && input.currentMbwG > 0 && input.hasValidSamplingMbw !== false) {
    const projectedMbwG = projectMbwWithTapering(currentMbwG, input.adgGPerDay, input.exactDaysFromNow, 50);
    if (projectedMbwG > 0) targets.push(buildScenario({ kind: 'horizon', targetSizeCountPerKg: 1000 / projectedMbwG,
      daysFromNow: input.exactDaysFromNow, input: { ...input, currentPopulation, currentMbwG },
      dailyFeedRate, startingDailyFeedKg, mortalityRate,
      pricePerKg: flatPrice ?? resolvePriceForSize(1000 / projectedMbwG, priceLadder), todayProfit: today.operatingProfit }));
  }

  const hasFeedProjectionBasis = startingDailyFeedKg > 0 || (input.historicalFcr !== null && input.historicalFcr !== undefined && input.historicalFcr > 0);
  if (targets.length > 0 && !hasFeedProjectionBasis) {
    warnings.push('Future feed cost cannot be projected without recent daily feed or historical FCR.');
  }

  targets.forEach((scenario) => {
    if (scenario.impliedIncrementalFcr !== null && input.historicalFcr && scenario.impliedIncrementalFcr > input.historicalFcr * 1.25) {
      warnings.push(`Target size ${scenario.targetSizeCountPerKg} implies FCR ${scenario.impliedIncrementalFcr}, materially above the historical FCR.`);
    }
  });

  const bestScenario = [today, ...targets].reduce((best, scenario) =>
    scenario.operatingProfit !== null && (best.operatingProfit === null || scenario.operatingProfit > best.operatingProfit)
      ? scenario : best
  );
  const incurredCostsComplete = Object.values(input.costsToDate).every((value) => value !== null && value !== undefined);
  const futureCostsComplete = targets.length === 0 || (
    input.projectedDailyAdditiveCost !== null && input.projectedDailyAdditiveCost !== undefined &&
    input.projectedDailyGeneralExpense !== null && input.projectedDailyGeneralExpense !== undefined &&
    input.projectedDailyOtherCost !== null
  );
  const hasCriticalFinanceData = input.feedUnitCostPerKg !== null && input.feedUnitCostPerKg !== undefined &&
    input.feedUnitCostPerKg > 0 && currentPricePerKg !== null && incurredCostsComplete && futureCostsComplete;
  if (input.feedUnitCostPerKg === null || input.feedUnitCostPerKg === undefined || input.feedUnitCostPerKg <= 0) {
    warnings.push('Feed unit cost is missing or zero; operating profit cannot be calculated without feed cost evidence.');
  }
  if (priceLadder.length === 0 || currentPricePerKg === null) {
    warnings.push('Market price tiers are missing. Financial revenue and operating profit require market prices.');
  }
  if (!incurredCostsComplete) warnings.push('One or more incurred cost categories are unavailable; financial comparison is withheld.');
  if (!futureCostsComplete) warnings.push('One or more future cost categories are unavailable; financial comparison is withheld.');
  const hasMeasuredMbw = input.currentMbwG > 0 && (input as any).hasValidSamplingMbw !== false;
  const hasCriticalData = currentPopulation > 0 && currentMbwG > 0 && hasMeasuredMbw &&
    priceLadder.length > 0 && nearestCurrentTierDistance <= 10;
  const canProjectGrowthSafely = hasFeedProjectionBasis || targets.length === 0;
  const decision: HarvestDecision = (!hasCriticalData || !hasCriticalFinanceData || !canProjectGrowthSafely)
    ? 'review_data'
    : bestScenario.operatingProfit !== null && today.operatingProfit !== null &&
      bestScenario.kind !== 'today' && bestScenario.operatingProfit > today.operatingProfit && bestScenario.operatingProfit > 0
      ? 'keep_growing'
      : 'harvest_now';
  const decisionReason = !hasCriticalData
    ? 'Critical population, MBW, or market-price data is missing.'
    : !hasCriticalFinanceData
      ? 'Required feed unit cost or market price evidence is missing; profit recommendation withheld.'
      : !canProjectGrowthSafely
        ? 'Future feed cost cannot be projected without recent feed records or historical FCR.'
        : decision === 'keep_growing'
          ? `Target size ${bestScenario.targetSizeCountPerKg} is projected to improve operating profit by ${round(bestScenario.incrementalProfitVsToday ?? 0)}.`
          : targets.length === 0
            ? 'No reachable larger market size has a valid, more profitable projection.'
            : 'Harvesting now has equal or higher projected operating profit than the reachable larger sizes.';

  return {
    decision,
    decisionReason,
    currentSizeCountPerKg: round(currentSizeCountPerKg, 1),
    currentPricePerKg: currentPricePerKg === null ? null : round(currentPricePerKg),
    feedDailyIncreaseRatePercent: round(dailyFeedRate * 100, 2),
    dailyMortalityRatePercent: round(mortalityRate * 100, 4),
    today,
    targets,
    bestScenario,
    warnings: Array.from(new Set(warnings)),
  };
};

export interface EvaluatePondHarvestDecisionOptions {
  currentDateKey?: string;
  now?: Date;
  timeZone?: string;
  priceLadder?: PriceTier[];
  pricePerKg?: number | null;
  projectedDailyOtherCost?: number | null;
  targetMbwG?: number | null;
  targetSizeCountPerKg?: number | null;
  daysToHarvest?: number | null;
  exactDaysFromNow?: number | null;
  maxProjectionDays?: number;
  startDate?: string | null;
  endDate?: string | null;
  ponds?: ProfitabilityPond[];
  feeds?: InventoryItemWithUsage[];
  additives?: InventoryItemWithUsage[];
  expenses?: ExpenseCostLike[];
}

export interface HarvestDecisionScenarioEvaluation {
  result: HarvestProfitabilityResult;
  metrics: PondMetricsWithHarvest;
  costSnapshot: PondProfitabilityCostSnapshot;
  recordedMortality: { dailyRatePercent: number; recordedDays: number; estimatedDeaths: number };
  recentDailyFeedTotals: DailyFeedTotal[];
  scope: {
    pondId: string;
    pondName: string;
    cycleId: string | null;
  };
  assumptions: {
    growthModel: string;
    assumedAdgGPerDay: number;
    mortalityBasis: 'recorded_mortality_trend' | 'biological_fallback' | 'unspecified';
    mortalityDailyRatePercent: number;
    feedCostUnitPerKg: number | null;
    maxProjectionDays: number;
  };
  missingEvidence: string[];
  marginBasis: 'operating_profit_after_recorded_incurred_and_supported_projected_costs';
  guardrails: {
    advisoryOnly: true;
    noFarmWrites: true;
    noHarvestDraftCreated: true;
    notes: string;
  };
}

/**
 * Reusable decision scenario evaluator mapping raw pond records, feed inventory,
 * and cost ledgers into the canonical harvest profitability decision.
 * Reuses canonical calculatePondMetricsWithHarvest, buildPondProfitabilityCostSnapshot,
 * and calculateRecordedDailyMortalityRate without fabricating missing data.
 */
export const evaluateHarvestDecisionForPond = ({
  pond,
  options = {},
}: {
  pond: SharedPond & ProfitabilityPond;
  options?: EvaluatePondHarvestDecisionOptions;
}): HarvestDecisionScenarioEvaluation => {
  const timeZone = options.timeZone;
  const now = options.now ?? new Date();
  const todayKey = normalizeFarmDateKey(options.currentDateKey ?? now, timeZone) ?? '';
  const earliestSampling = (pond.samplings || []).map((s: any) => s.date).filter(Boolean).sort()[0];
  const cycleStart = pond.cycleStartedAt || pond.docStart || earliestSampling || todayKey;
  const effectivePond: SharedPond & ProfitabilityPond = {
    ...pond,
    cycleStartedAt: pond.cycleStartedAt || pond.docStart || cycleStart,
  };

  const metrics = calculatePondMetricsWithHarvest(effectivePond, timeZone, {
    currentDateKey: options.currentDateKey,
    now,
  });

  const feeds = options.feeds || [];
  const additives = options.additives || [];
  const expenses = options.expenses || [];
  const ponds = options.ponds || [effectivePond];

  const costSnapshot = buildPondProfitabilityCostSnapshot({
    pond: effectivePond,
    ponds,
    feeds,
    additives,
    expenses,
    startDate: options.startDate || cycleStart,
    endDate: options.endDate || todayKey,
    timeZone,
  });

  const recordedMortality = calculateRecordedDailyMortalityRate({
    records: (pond.mortalityRecords || []) as MortalityRateRecordLike[],
    currentPopulation: metrics.currentPopulation,
    now,
    timeZone,
  });

  const activeCycleIds = [pond.cycleId, pond.pondCycleId].filter(Boolean);
  const currentCycleFeeds = feeds.map(item => ({ ...item, usageHistory: (item.usageHistory || []).filter(usage => {
    const ids = [usage.cycleId, usage.pondCycleId].filter(Boolean);
    const date = validDate(usage.date, timeZone);
    return date && date >= (validDate(cycleStart, timeZone) || todayKey) && date <= todayKey &&
      (!ids.length || !activeCycleIds.length || ids.some(id => activeCycleIds.includes(id)));
  }) }));
  const recentDailyFeedTotals = buildDailyFeedTotalsForPond(currentCycleFeeds, pond.id, timeZone);
  const priceLadder = [...(options.priceLadder || [])];
  const explicitCurrentPrice = finite(options.pricePerKg);
  if (explicitCurrentPrice !== null && explicitCurrentPrice > 0 && metrics.latestMbw > 0) {
    priceLadder.unshift({ sizeCountPerKg: 1000 / metrics.latestMbw, pricePerKg: explicitCurrentPrice });
  }

  const initialPopulation = Number(pond.initialPopulation || pond.initialStock || 0);
  const historicalFcr = metrics.biomassGainFCR > 0 ? metrics.biomassGainFCR : metrics.adjustedFCR;
  const hasValidSamplingMbw = (pond.samplings || []).some((sampling: any) =>
    !isBaselineSampling(sampling) && getSamplingMbw(sampling) > 0
  );

  const result = calculateHarvestProfitability({
    currentPopulation: metrics.currentPopulation,
    initialPopulation: initialPopulation > 0 ? initialPopulation : null,
    currentMbwG: metrics.latestMbw,
    currentSurvivalRatePercent: metrics.adjustedSR,
    adgGPerDay: metrics.adg,
    historicalFcr: historicalFcr > 0 ? historicalFcr : null,
    dailyMortalityRatePercent: recordedMortality.recordedDays > 0 ? recordedMortality.dailyRatePercent : null,
    fallbackDailyMortalityRatePercent: metrics.biomassEstimate.expectedDailyMortalityRatePercent,
    recentDailyFeedTotals,
    feedUnitCostPerKg: costSnapshot.feedUnitCostPerKg,
    priceLadder,
    flatPricePerKg: explicitCurrentPrice,
    costsToDate: costSnapshot.costsToDate,
    projectedDailyAdditiveCost: costSnapshot.projectedDailyAdditiveCost,
    projectedDailyGeneralExpense: costSnapshot.projectedDailyGeneralExpense,
    projectedDailyOtherCost: options.projectedDailyOtherCost === undefined ? null : options.projectedDailyOtherCost,
    targetMbwG: options.targetMbwG,
    targetSizeCountPerKg: options.targetSizeCountPerKg,
    hasValidSamplingMbw,
    exactDaysFromNow: options.exactDaysFromNow,
    maxProjectionDays: options.daysToHarvest ?? options.maxProjectionDays,
    timeZone,
    now,
  });

  const missingEvidence: string[] = [];
  if (!hasValidSamplingMbw) {
    missingEvidence.push('missing_valid_sampling_mbw');
  }
  if (metrics.currentPopulation <= 0) {
    missingEvidence.push('missing_current_population');
  }
  if (recentDailyFeedTotals.length === 0) {
    missingEvidence.push('missing_recent_daily_feed_records');
  }
  if (recordedMortality.recordedDays === 0) {
    missingEvidence.push('missing_recorded_mortality_observations');
  }
  if (priceLadder.length === 0) {
    missingEvidence.push('missing_market_price');
    missingEvidence.push('missing_market_price_ladder');
  }
  if (costSnapshot.feedUnitCostPerKg === null || costSnapshot.feedUnitCostPerKg <= 0) {
    missingEvidence.push('missing_historical_feed_unit_cost');
  }

  const mortalityBasis: 'recorded_mortality_trend' | 'biological_fallback' | 'unspecified' =
    recordedMortality.recordedDays > 0
      ? 'recorded_mortality_trend'
      : (metrics.biomassEstimate?.expectedDailyMortalityRatePercent ?? 0) > 0
        ? 'biological_fallback'
        : 'unspecified';

  return {
    result,
    metrics,
    costSnapshot,
    recordedMortality,
    recentDailyFeedTotals,
    scope: {
      pondId: pond.id,
      pondName: pond.name || (pond as any).pondName || pond.id,
      cycleId: pond.cycleId || pond.pondCycleId || null,
    },
    assumptions: {
      growthModel: 'von_bertalanffy_tapered_growth',
      assumedAdgGPerDay: metrics.adg,
      mortalityBasis,
      mortalityDailyRatePercent: result.dailyMortalityRatePercent,
      feedCostUnitPerKg: costSnapshot.feedUnitCostPerKg,
      maxProjectionDays: options.daysToHarvest ?? options.maxProjectionDays ?? 120,
    },
    missingEvidence,
    marginBasis: 'operating_profit_after_recorded_incurred_and_supported_projected_costs',
    guardrails: {
      advisoryOnly: true,
      noFarmWrites: true,
      noHarvestDraftCreated: true,
      notes: 'Pure read-only analytical evaluation. No harvest records or procurement transactions were created or modified in Firestore.',
    },
  };
};
