import type { OrsonQuestionFocus } from './types';

const recordFields: Record<string, string> = {
  feed_kg: 'feedKg',
  feeding_response: 'feedingResponse',
  do_morning_mg_l: 'doMorningMgL',
  do_evening_mg_l: 'doEveningMgL',
  ph_morning: 'phMorning',
  ph_evening: 'phEvening',
  ammonia_mg_l: 'ammoniaMgL',
  salinity_ppt: 'salinityPpt',
  temperature_c: 'temperatureC',
  transparency_cm: 'transparencyCm',
  water_exchange_pct: 'waterExchangePercent',
  mortality: 'mortalityCount',
  mbw_g: 'mbwG',
};

export function buildOrsonTimelineHint(question: string, focus: OrsonQuestionFocus) {
  if (focus.route !== 'farm_analysis' || focus.analysisMode !== 'standard' || !focus.isPondSpecific ||
    !focus.focusedPondId || focus.comparedPondNames?.length !== 1 || focus.containsUserReportedMeasurements ||
    focus.suppressPondAnalysis || focus.requestedDates.length > 1 || !focus.requestedFields.length ||
    /\b(?:chart|graph|plot|grafik)\b/i.test(question)) return undefined;

  const ranges = [...question.matchAll(/\b(?:last|past)\s+(\d{1,2}|seven|fourteen|thirty)\s+days\b|\b(\d{1,2}|seven|fourteen|thirty)\s+days\s+ending\b|\b(\d{1,2})\s+hari\s+terakhir\b/gi)];
  if (ranges.length !== 1) return undefined;
  const [, relative, ending, indonesian] = ranges[0];
  const count = (relative || ending || indonesian).toLowerCase();
  const days = count === 'seven' ? 7 : count === 'fourteen' ? 14 : count === 'thirty' ? 30 : Number(count);
  if (days < 7 || days > 30 || (ending && !focus.requestedDates.length)) return undefined;

  const fields = focus.requestedFields.map(field => recordFields[field]);
  if (fields.some(field => !field)) return undefined;
  const endDate = focus.requestedDates[0];
  return { pondId: focus.focusedPondId, days, fields, ...(endDate ? { endDate } : {}) };
}
