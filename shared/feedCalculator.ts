import { getFeedRateFromMbw } from './pondCalculations';

export const SHRIMPLY_FR_WEIGHT_RANGE = { min: 1.65, max: 35 } as const;

export function parseFeedCalculatorNumber(input: string, whole = false): number | null {
  const trimmed = input.trim();
  const pattern = whole ? /^\d+$/ : /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
  if (!pattern.test(trimmed)) return null;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) && (!whole || Number.isSafeInteger(value)) ? value : null;
}

export function getShrimplyCalculatorFeedRate(weightG: number | null): number | null {
  if (weightG === null || !Number.isFinite(weightG) || weightG < SHRIMPLY_FR_WEIGHT_RANGE.min || weightG > SHRIMPLY_FR_WEIGHT_RANGE.max) return null;
  const rate = getFeedRateFromMbw(weightG);
  return rate === null ? null : Number(rate.toFixed(2));
}

type BiomassInput = { mode: 'biomass'; biomassKg: number | null } | {
  mode: 'population';
  stockedCount: number | null;
  survivalPercent: number | null;
  harvestedCount: number | null;
  weightG: number | null;
};

type FeedPlanError = 'biomass' | 'stocked' | 'survival' | 'harvested' | 'weight' | 'feedRate' | 'feedings' | 'values';
type FeedPlanEstimate = { biomassKg: number; dailyFeedKg: number; feedPerMealKg: number } | { error: FeedPlanError };

export function calculateFeedPlan(input: BiomassInput, feedRatePercent: number | null, feedingsPerDay: number | null): FeedPlanEstimate {
  let biomassKg: number;
  if (input.mode === 'biomass') {
    if (input.biomassKg === null || !Number.isFinite(input.biomassKg) || input.biomassKg <= 0) return { error: 'biomass' };
    biomassKg = input.biomassKg;
  } else {
    const { stockedCount, survivalPercent, harvestedCount, weightG } = input;
    if (stockedCount === null || !Number.isSafeInteger(stockedCount) || stockedCount < 1) return { error: 'stocked' };
    if (survivalPercent === null || !Number.isFinite(survivalPercent) || survivalPercent < 0 || survivalPercent > 100) return { error: 'survival' };
    if (harvestedCount === null || !Number.isSafeInteger(harvestedCount) || harvestedCount < 0) return { error: 'harvested' };
    if (weightG === null || !Number.isFinite(weightG) || weightG <= 0) return { error: 'weight' };
    const remainingPopulation = Math.max(0, stockedCount * (survivalPercent / 100) - harvestedCount);
    biomassKg = remainingPopulation * (weightG / 1000);
  }

  if (feedRatePercent === null || !Number.isFinite(feedRatePercent) || feedRatePercent < 0 || feedRatePercent > 100) return { error: 'feedRate' };
  if (feedingsPerDay === null || !Number.isSafeInteger(feedingsPerDay) || feedingsPerDay < 1) return { error: 'feedings' };
  const dailyFeedKg = biomassKg * (feedRatePercent / 100);
  if (!Number.isFinite(biomassKg) || !Number.isFinite(dailyFeedKg)) return { error: 'values' };
  return { biomassKg, dailyFeedKg, feedPerMealKg: dailyFeedKg / feedingsPerDay };
}
