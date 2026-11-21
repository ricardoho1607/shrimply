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

const calendarPeriods: Record<string, string> = {
  'this week': 'this_week',
  'minggu ini': 'this_week',
  'last week': 'last_week',
  'minggu lalu': 'last_week',
  'this month': 'this_month',
  'bulan ini': 'this_month',
  'last month': 'last_month',
  'bulan lalu': 'last_month',
};

const rollingDays: Record<string, number> = {
  seven: 7,
  fourteen: 14,
  thirty: 30,
  'past week': 7,
  'seminggu terakhir': 7,
  'past month': 30,
  'sebulan terakhir': 30,
};

const TIMELINE_RANGE_PATTERN = /\b(?:(?:last|past)\s+(\d{1,2}|seven|fourteen|thirty)\s+days|(\d{1,2}|seven|fourteen|thirty)\s+days\s+ending|(\d{1,2})\s+hari\s+terakhir|((?:last|past)\s+(?:2|two)\s+weeks|2\s+minggu\s+terakhir)|((?:this|last|past)\s+(?:week|month)|(?:minggu|bulan)\s+(?:ini|lalu)|(?:seminggu|sebulan)\s+terakhir))\b/gi;

export function stripOrsonTimelineRanges(question: string) {
  return question.replace(TIMELINE_RANGE_PATTERN, ' ');
}

export function buildOrsonTimelineHint(question: string, focus: OrsonQuestionFocus) {
  if (focus.route !== 'farm_analysis' || focus.analysisMode !== 'standard' || !focus.isPondSpecific ||
    !focus.focusedPondId || focus.comparedPondNames?.length !== 1 || focus.containsUserReportedMeasurements ||
    focus.suppressPondAnalysis || focus.requestedDates.length > 1 || !focus.requestedFields.length ||
    /\b(?:chart|graph|plot|grafik)\b/i.test(question)) return undefined;

  const fields = focus.requestedFields.map(field => recordFields[field]);
  if (fields.some(field => !field)) return undefined;
  const ranges = [...question.toLowerCase().replace(/\s+/g, ' ').matchAll(TIMELINE_RANGE_PATTERN)];
  if (ranges.length !== 1) return undefined;
  const [, relative, ending, indonesian, twoWeeks, phrase] = ranges[0];
  const endDate = focus.requestedDates[0];
  const target = { pondId: focus.focusedPondId, fields };
  const period = calendarPeriods[phrase];
  if (period) return endDate ? undefined : { ...target, period };

  const count = relative || ending || indonesian || phrase;
  const days = twoWeeks ? 14 : rollingDays[count] ?? Number(count);
  if (!Number.isInteger(days) || days < 1 || days > 30 || (ending && !endDate)) return undefined;
  return { ...target, days, ...(endDate ? { endDate } : {}) };
}
