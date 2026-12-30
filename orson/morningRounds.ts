import { calculatePondsMetrics } from './metrics';
import { normalizePondsData } from './normalizePondData';
import { analyzePondsRisks } from './riskEngine';
import { getFarmDateKey } from '../shared/farmDate';
import type { OrsonCommand, OrsonOperation } from '../shared/orsonAgentContract';
import type { OrsonPondMetrics, OrsonRiskReport, OrsonRiskSeverity } from './types';

export type MorningRoundTier = 'red' | 'amber' | 'green';

export type MorningWaterDraftValues = {
  doMorning: string;
  phMorning: string;
  temperatureMorning: string;
  salinity: string;
};

export type MorningRoundItem = {
  pondId: string;
  pondName: string;
  cycleId?: string;
  doc: number | null;
  tier: MorningRoundTier;
  severity: OrsonRiskSeverity;
  hasTodayWater: boolean;
  latestDoMin: number | null;
  latestPhRange: string | null;
  latestMbwG: number | null;
  headline: string;
  nextAction: string;
  inspectPrompt: string;
  logPrompt: string;
};

export type MorningRoundsSummary = {
  dateKey: string;
  items: MorningRoundItem[];
  counts: { red: number; amber: number; green: number; total: number };
};

const TIER_ORDER: Record<MorningRoundTier, number> = { red: 0, amber: 1, green: 2 };

export const roundsCheckedStorageKey = (identity: string, dateKey: string): string =>
  `orson_rounds_checked_v1:${identity}:${dateKey}`;

export const parseCheckedPondIds = (raw: string | null): string[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

const formatPhRange = (metric: OrsonPondMetrics): string | null => {
  const m = metric.latestPhMorning;
  const e = metric.latestPhEvening;
  if (m !== null && e !== null) return `${m.toFixed(1)} / ${e.toFixed(1)}`;
  if (m !== null) return m.toFixed(1);
  if (e !== null) return e.toFixed(1);
  return null;
};

const resolveTier = (report: OrsonRiskReport | undefined, hasTodayWater: boolean): MorningRoundTier => {
  const sev = report?.overallSeverity ?? 'info';
  if (sev === 'critical') return 'red';
  if (sev === 'warning' || sev === 'watch' || !hasTodayWater) return 'amber';
  return 'green';
};

export const buildMorningRounds = (
  ponds: Record<string, any>[],
  options: { now?: Date; timeZone?: string; language?: string } = {},
): MorningRoundsSummary => {
  const now = options.now ?? new Date();
  const timeZone = options.timeZone;
  const isId = options.language === 'id';
  const dateKey = getFarmDateKey(now, timeZone);

  const normalized = normalizePondsData(ponds, { now, timeZone }).filter((p) => p.cycleStatus !== 'ended');
  if (!normalized.length) {
    return { dateKey, items: [], counts: { red: 0, amber: 0, green: 0, total: 0 } };
  }

  const metrics = calculatePondsMetrics(normalized);
  const reports = analyzePondsRisks(metrics, now);
  const reportByPond = new Map<string, OrsonRiskReport>();
  for (const report of reports) {
    if (report.pondId) reportByPond.set(report.pondId, report);
  }
  const metricByPond = new Map<string, OrsonPondMetrics>();
  for (const metric of metrics) {
    if (metric.pondId) metricByPond.set(metric.pondId, metric);
  }

  const items: MorningRoundItem[] = normalized.map((pond) => {
    const pondId = pond.id || pond.pondName;
    const metric = metricByPond.get(pondId);
    const report = reportByPond.get(pondId);
    const hasTodayWater = Boolean(
      (pond.records || []).some((r) =>
        r.date === dateKey && (
          r.doMorning !== null || r.doEvening !== null ||
          r.phMorning !== null || r.phEvening !== null ||
          r.temperatureC !== null || (r.temperatureMorningC ?? null) !== null || (r.temperatureEveningC ?? null) !== null
        ),
      ),
    );
    const tier = resolveTier(report, hasTodayWater);
    const activeFinding = report?.findings.find((f) => !f.isHistorical && f.status !== 'historical' && f.id !== 'missing_data');

    const headline = activeFinding
      ? activeFinding.summary
      : !hasTodayWater
        ? (isId ? 'Belum ada catatan kualitas air hari ini.' : 'No water reading logged yet today.')
        : (isId ? 'Parameter terbaru dalam batas pantauan normal.' : 'Latest readings within normal watch range.');

    const nextAction = activeFinding?.recommendation
      ? activeFinding.recommendation
      : !hasTodayWater
        ? (isId ? 'Catat DO, pH, dan suhu pagi.' : 'Log morning DO, pH, and temperature.')
        : (isId ? 'Lanjutkan pemantauan rutin dan cek anco.' : 'Continue routine checks and inspect feed trays.');

    const doc = metric?.currentDoc ?? pond.currentDoc ?? null;
    const inspectPrompt = isId
      ? `Lakukan pemeriksaan pagi untuk Kolam ${pond.pondName} (DOC ${doc ?? 0}): tinjau risiko terbaru, kualitas air, pakan, dan langkah prioritas hari ini.`
      : `Run a morning inspection for Pond ${pond.pondName} (DOC ${doc ?? 0}): review active risks, water quality, feed, and top priorities today.`;

    const logPrompt = isId
      ? `Catat kualitas air pagi Kolam ${pond.pondName} hari ini: DO pagi ..., pH pagi ..., suhu pagi ...`
      : `Log today's morning water quality for Pond ${pond.pondName}: morning DO ..., morning pH ..., morning temp ...`;

    return {
      pondId,
      pondName: pond.pondName,
      cycleId: pond.cycleId ?? undefined,
      doc,
      tier,
      severity: report?.overallSeverity ?? 'info',
      hasTodayWater,
      latestDoMin: metric?.doMinimumLatest ?? null,
      latestPhRange: metric ? formatPhRange(metric) : null,
      latestMbwG: metric?.latestMbwG ?? null,
      headline,
      nextAction,
      inspectPrompt,
      logPrompt,
    };
  });

  items.sort((a, b) => {
    const tierDiff = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
    if (tierDiff !== 0) return tierDiff;
    return a.pondName.localeCompare(b.pondName, undefined, { numeric: true, sensitivity: 'base' });
  });

  const counts = {
    red: items.filter((i) => i.tier === 'red').length,
    amber: items.filter((i) => i.tier === 'amber').length,
    green: items.filter((i) => i.tier === 'green').length,
    total: items.length,
  };

  return { dateKey, items, counts };
};

const parseOptionalNonNegativeNumber = (raw: string): number | null => {
  const normalized = (raw || '').trim().replace(',', '.');
  if (!normalized) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
};

export const buildMorningWaterCommand = (
  pondId: string,
  dateKey: string,
  input: MorningWaterDraftValues,
): OrsonCommand | null => {
  const values: Record<string, number> = {};
  const doVal = parseOptionalNonNegativeNumber(input.doMorning);
  const phVal = parseOptionalNonNegativeNumber(input.phMorning);
  const tempVal = parseOptionalNonNegativeNumber(input.temperatureMorning);
  const salVal = parseOptionalNonNegativeNumber(input.salinity);
  if (doVal !== null) values.doMorning = doVal;
  if (phVal !== null) values.phMorning = phVal;
  if (tempVal !== null) values.temperatureMorning = tempVal;
  if (salVal !== null) values.salinity = salVal;
  if (Object.keys(values).length === 0) return null;
  return {
    id: `morning_water_${pondId}_${dateKey}`,
    type: 'upsert_water_quality',
    date: dateKey,
    pondId,
    values,
  };
};

export const shouldAutoConfirmMorningWater = (op: OrsonOperation | null): boolean => {
  if (!op || op.state !== 'draft' || !op.rows || op.rows.length !== 1) return false;
  const row = op.rows[0];
  if (!row.valid || (row.warnings && row.warnings.length > 0)) return false;
  const before = row.before || {};
  for (const key of Object.keys(row.command.values || {})) {
    const existing = before[key];
    if (existing !== null && existing !== undefined && existing !== '') {
      return false;
    }
  }
  return true;
};

export const formatMorningWaterSavedSummary = (
  pondName: string,
  dateKey: string,
  values: Record<string, string | number | boolean>,
  language?: string,
): string => {
  const isId = language === 'id';
  const parts: string[] = [];
  if (values.doMorning !== undefined) {
    parts.push(`${isId ? 'DO pagi' : 'morning DO'} ${values.doMorning} mg/L`);
  }
  if (values.phMorning !== undefined) {
    parts.push(`${isId ? 'pH pagi' : 'morning pH'} ${values.phMorning}`);
  }
  if (values.temperatureMorning !== undefined) {
    parts.push(`${isId ? 'suhu pagi' : 'morning temp'} ${values.temperatureMorning} °C`);
  }
  if (values.salinity !== undefined) {
    parts.push(`${isId ? 'salinitas' : 'salinity'} ${values.salinity} ppt`);
  }
  const detail = parts.join(', ');
  return isId
    ? `Kualitas air pagi Kolam ${pondName} (${dateKey}) tersimpan: ${detail}.`
    : `Saved morning water quality for Pond ${pondName} (${dateKey}): ${detail}.`;
};
