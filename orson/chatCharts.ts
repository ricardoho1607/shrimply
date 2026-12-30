import { isExplicitFarmAction } from '../shared/orsonAgentContract';
import { normalizePondData } from './normalizePondData';

export type OrsonChartKind = 'do' | 'ph' | 'mbw' | 'feed_mortality';

export type OrsonChartPoint = {
  date: string;
  label: string;
  primary: number | null;
  secondary?: number | null;
};

export type OrsonInlineChartSpec = {
  kind: OrsonChartKind;
  title: string;
  pondId: string;
  pondName: string;
  unit: string;
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor: string;
  secondaryColor?: string;
  thresholdLow?: number;
  thresholdHigh?: number;
  summary: string;
  points: OrsonChartPoint[];
};

const shortDateLabel = (isoDate: string): string => {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${Number(parts[1])}/${Number(parts[2])}`;
};

const hasAtLeastTwo = (points: OrsonChartPoint[]): boolean =>
  points.filter((p) => p.primary !== null || (p.secondary !== undefined && p.secondary !== null)).length >= 2;

const findTargetPond = (
  ponds: Record<string, any>[],
  options: { pondId?: string; messageText: string; promptText?: string },
): Record<string, any> | null => {
  const active = ponds.filter((p) => p && p.cycleStatus !== 'ended');
  if (!active.length) return null;
  if (options.pondId) {
    const match = active.find((p) => p.id === options.pondId);
    if (match) return match;
  }
  const combined = `${options.promptText || ''}\n${options.messageText || ''}`.toLowerCase();
  const namedMatches = active.filter((p) => {
    const name = String(p.pondName || '').trim().toLowerCase();
    return name.length >= 2 && combined.includes(name);
  });
  if (namedMatches.length === 1) return namedMatches[0];
  if (active.length === 1) return active[0];
  return null;
};

const isDraftOrEntryReply = (messageText: string, promptText?: string, hasOperations?: boolean): boolean => {
  if (hasOperations) return true;
  if (promptText && isExplicitFarmAction(promptText)) return true;
  return /\b(draf sudah disiapkan|review farm entries|draft ready|belum ada data yang disimpan|no data has been saved|konfirmasi untuk menyimpan)\b/i.test(messageText);
};

export const buildOrsonInlineCharts = (params: {
  ponds: Record<string, any>[];
  pondId?: string;
  messageText: string;
  promptText?: string;
  hasOperations?: boolean;
  language?: string;
  timeZone?: string;
  now?: Date;
}): OrsonInlineChartSpec[] => {
  // Never attach charts to farm-entry / draft confirmation turns.
  if (isDraftOrEntryReply(params.messageText, params.promptText, params.hasOperations)) {
    return [];
  }

  const target = findTargetPond(params.ponds, {
    pondId: params.pondId,
    messageText: params.messageText,
    promptText: params.promptText,
  });
  if (!target) return [];

  const isId = params.language === 'id';
  const prompt = (params.promptText || '').toLowerCase();
  const combined = `${prompt} ${(params.messageText || '').toLowerCase()}`;

  // Only show inline charts when the turn is actually analyzing trends, history, comparisons, or a pond summary/inspection.
  const isSummaryOrTrendIntent = /\b(trend|tren|chart|grafik|graph|history|riwayat|compare|banding|summary|ringkas|overview|inspect|pemeriksaan|tinjau|review|last \d+ days|\d+ hari terakhir|growth|pertumbuhan|curve|kurva)\b/i.test(combined);
  if (!isSummaryOrTrendIntent) return [];

  const wantsDo = /\b(do|oxygen|oksigen|aerat|kincir|water quality|kualitas air|water reading|catatan air|pemeriksaan pagi|morning inspection)\b/i.test(combined);
  const wantsPh = /\b(ph|water quality|kualitas air|water reading|catatan air|pemeriksaan pagi|morning inspection)\b/i.test(combined);
  const wantsGrowth = /\b(mbw|mean body weight|bobot rata|weight|berat udang|growth|pertumbuhan|adg|sampling|size|ukuran udang|harvest|panen)\b/i.test(combined);
  const wantsFeedMort = /\b(feed|pakan|fcr|appetite|nafsu makan|mortal|kematian|death|anco)\b/i.test(combined);
  if (!wantsDo && !wantsPh && !wantsGrowth && !wantsFeedMort) return [];

  const normalized = normalizePondData(target, { now: params.now ?? new Date(), timeZone: params.timeZone });
  const targetPondId = normalized.id || String(target.id || normalized.pondName);
  const charts: OrsonInlineChartSpec[] = [];

  // Aggregate records by date so we show the pond's latest recorded readings even if older than 14 days.
  const byDate = new Map<string, {
    date: string;
    doMorning: number | null;
    doEvening: number | null;
    phMorning: number | null;
    phEvening: number | null;
    mbwG: number | null;
    feedKg: number | null;
    mortalityCount: number | null;
  }>();

  for (const r of normalized.records || []) {
    if (!r.date) continue;
    const existing = byDate.get(r.date) ?? {
      date: r.date,
      doMorning: null,
      doEvening: null,
      phMorning: null,
      phEvening: null,
      mbwG: null,
      feedKg: null,
      mortalityCount: null,
    };
    if (r.doMorning !== null) existing.doMorning = r.doMorning;
    if (r.doEvening !== null) existing.doEvening = r.doEvening;
    if (r.phMorning !== null) existing.phMorning = r.phMorning;
    if (r.phEvening !== null) existing.phEvening = r.phEvening;
    if (r.mbwG !== null && r.mbwG > 0) existing.mbwG = r.mbwG;
    if (r.feedKg !== null) existing.feedKg = r.feedKg;
    if (r.mortalityCount !== null && r.mortalityCount > 0) {
      existing.mortalityCount = (existing.mortalityCount ?? 0) + r.mortalityCount;
    }
    byDate.set(r.date, existing);
  }

  const ordered = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  // 1. Dissolved Oxygen (Morning vs Evening)
  const doPoints: OrsonChartPoint[] = ordered
    .filter((d) => d.doMorning !== null || d.doEvening !== null)
    .slice(-10)
    .map((d) => ({
      date: d.date,
      label: shortDateLabel(d.date),
      primary: d.doMorning,
      secondary: d.doEvening,
    }));
  if (wantsDo && hasAtLeastTwo(doPoints)) {
    const vals = doPoints.flatMap((p) => [p.primary, p.secondary]).filter((v): v is number => typeof v === 'number');
    const minDo = Math.min(...vals);
    const maxDo = Math.max(...vals);
    charts.push({
      kind: 'do',
      title: isId ? 'Oksigen Terlarut (DO)' : 'Dissolved Oxygen (DO)',
      pondId: targetPondId,
      pondName: normalized.pondName,
      unit: 'mg/L',
      primaryLabel: isId ? 'Pagi' : 'Morning',
      secondaryLabel: isId ? 'Sore' : 'Evening',
      primaryColor: '#d97706',
      secondaryColor: '#0F4C75',
      thresholdLow: 4.0,
      summary: `${minDo.toFixed(1)} - ${maxDo.toFixed(1)} mg/L`,
      points: doPoints,
    });
  }

  // 2. pH (Morning vs Evening)
  const phPoints: OrsonChartPoint[] = ordered
    .filter((d) => d.phMorning !== null || d.phEvening !== null)
    .slice(-10)
    .map((d) => ({
      date: d.date,
      label: shortDateLabel(d.date),
      primary: d.phMorning,
      secondary: d.phEvening,
    }));
  if (wantsPh && hasAtLeastTwo(phPoints)) {
    const swings = phPoints
      .filter((p) => p.primary !== null && p.secondary !== null)
      .map((p) => Math.abs((p.secondary as number) - (p.primary as number)));
    const maxSwing = swings.length ? Math.max(...swings) : null;
    charts.push({
      kind: 'ph',
      title: isId ? 'Tren pH Pagi / Sore' : 'pH Morning / Evening',
      pondId: targetPondId,
      pondName: normalized.pondName,
      unit: '',
      primaryLabel: isId ? 'Pagi' : 'Morning',
      secondaryLabel: isId ? 'Sore' : 'Evening',
      primaryColor: '#d97706',
      secondaryColor: '#4a78a8',
      thresholdLow: 7.5,
      thresholdHigh: 8.5,
      summary: maxSwing !== null
        ? (isId ? `Ayunan maks ${maxSwing.toFixed(2)}` : `Max swing ${maxSwing.toFixed(2)}`)
        : `${phPoints.length} ${isId ? 'hari' : 'days'}`,
      points: phPoints,
    });
  }

  // 3. MBW Growth Curve (ONLY when growth/MBW/sampling/harvest is actually discussed)
  const mbwPoints: OrsonChartPoint[] = ordered
    .filter((d) => d.mbwG !== null && d.mbwG > 0)
    .slice(-10)
    .map((d) => ({
      date: d.date,
      label: shortDateLabel(d.date),
      primary: d.mbwG,
    }));
  if (wantsGrowth && hasAtLeastTwo(mbwPoints)) {
    const first = mbwPoints[0].primary as number;
    const latest = mbwPoints[mbwPoints.length - 1].primary as number;
    charts.push({
      kind: 'mbw',
      title: isId ? 'Kurva Pertumbuhan (MBW)' : 'MBW Growth Curve',
      pondId: targetPondId,
      pondName: normalized.pondName,
      unit: 'g',
      primaryLabel: 'MBW',
      primaryColor: '#0F4C75',
      summary: `${first.toFixed(1)}g -> ${latest.toFixed(1)}g`,
      points: mbwPoints,
    });
  }

  // 4. Daily Feed vs Mortality (ONLY when feed/FCR/mortality is actually discussed)
  const feedMortPoints: OrsonChartPoint[] = ordered
    .filter((d) => d.feedKg !== null || (d.mortalityCount !== null && d.mortalityCount > 0))
    .slice(-10)
    .map((d) => ({
      date: d.date,
      label: shortDateLabel(d.date),
      primary: d.feedKg,
      secondary: d.mortalityCount,
    }));
  if (wantsFeedMort && hasAtLeastTwo(feedMortPoints)) {
    const totalFeed = feedMortPoints.reduce((acc, p) => acc + (p.primary ?? 0), 0);
    const totalMort = feedMortPoints.reduce((acc, p) => acc + (p.secondary ?? 0), 0);
    charts.push({
      kind: 'feed_mortality',
      title: isId ? 'Pakan vs Mortalitas' : 'Feed vs Mortality',
      pondId: targetPondId,
      pondName: normalized.pondName,
      unit: 'kg',
      primaryLabel: isId ? 'Pakan (kg)' : 'Feed (kg)',
      secondaryLabel: isId ? 'Mortalitas (ekor)' : 'Mortality (pcs)',
      primaryColor: '#4a78a8',
      secondaryColor: '#dc2626',
      summary: totalMort > 0
        ? `${Math.round(totalFeed)} kg · ${totalMort} ${isId ? 'ekor' : 'pcs'}`
        : `${Math.round(totalFeed)} kg`,
      points: feedMortPoints,
    });
  }

  return charts;
};
