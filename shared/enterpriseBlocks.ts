import {
  calculatePondMetricsWithHarvest,
  getLatestValidMbwSampling,
  getPondCurrentDoc,
  getPondInitialWeight,
  toFiniteNumber,
  type SharedMortalityRecord,
  type SharedPond,
  type SharedSampling,
} from './pondCalculations';
import { calculatePondMetrics } from '../orson/metrics';
import { normalizePondData } from '../orson/normalizePondData';
import { analyzePondRisks } from '../orson/riskEngine';
import { currentWater } from '../orson/fieldWater';
import { getFarmDateKey, normalizeFarmDateKey, shiftDateKey } from './farmDate';
import type { OrsonRiskFinding, OrsonRiskId } from '../orson/types';

export type EnterprisePondRisk = 'stable' | 'warning' | 'high-risk' | 'unknown';

export interface FarmBlock {
  id: string;
  companyId: string;
  name: string;
  assignedTechnicianId?: string | null;
  assignedTechnicianName?: string | null;
  assignedTechnicianEmail?: string | null;
  createdAt?: unknown;
  createdBy?: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface EnterpriseTechnician {
  id: string;
  uid: string;
  name: string;
  email: string;
}

export const getEnterpriseTechnicianLabel = (
  name?: string | null,
  email?: string | null,
  fallback = 'Technician',
): string => {
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  if (normalizedName) return normalizedName;

  const normalizedEmail = typeof email === 'string' ? email.trim() : '';
  return normalizedEmail || fallback;
};

export interface EnterpriseSampling extends SharedSampling {
  observedAt?: string;
  measuredAt?: string;
  observedAtByField?: Record<string, string>;
  ammoniaBasis?: string;
  nitriteBasis?: string;
  nitriteMgL?: number | string | null;
  alkalinity?: number | string | null;
  temperatureMorning?: number | string | null;
  temperatureEvening?: number | string | null;
  phMorning?: number | string | null;
  phEvening?: number | string | null;
  doMorning?: number | string | null;
  doEvening?: number | string | null;
  salinity?: number | string | null;
  transparency?: number | string | null;
  temperature?: number | string | null;
  ammonia?: number | string | null;
  weatherEvent?: 'rain' | 'heavy_rain' | 'sudden_cloud' | null;
  waterExchangePercent?: number | string | null;
  sludgeLoad?: 'low' | 'moderate' | 'high' | null;
  surfaceScum?: boolean | null;
  shrimpBehaviour?: 'normal' | 'abnormal' | null;
}

export interface EnterprisePond extends SharedPond {
  id: string;
  pondName: string;
  pondArea?: number;
  density?: number;
  physicalPondId?: string | null;
  previousCyclePondId?: string | null;
  blockId?: string | null;
  blockName?: string | null;
  cycleId?: string | null;
  cycleName?: string | null;
  pondCycleId?: string | null;
  cycleStatus?: 'active' | 'ended';
  latestLabStatus?: Record<string, any> | null;
  samplings?: EnterpriseSampling[] | null;
  mortalityRecords?: SharedMortalityRecord[] | null;
}

export interface EnterpriseBlockLinkedRecord {
  blockId?: string | null;
}

export type EnterpriseWarningTranslationCode =
  | 'mortality'
  | 'missing_water_quality'
  | 'low_do'
  | 'unsafe_ph'
  | 'ph_swing'
  | 'low_salinity';

export interface EnterpriseWarning {
  displayValues?: OrsonRiskFinding['displayValues'];
  code: 'recovered' | EnterpriseWarningTranslationCode | OrsonRiskId | `cross_parameter_risk:${string}`;
  translationCode?: EnterpriseWarningTranslationCode;
  label: string;
  severity: 'warning' | 'critical';
  observedAt?: string;
  recommendation?: string;
  destination: 'water_quality' | 'pond_details';
  value?: number;
  unit?: string;
}

export interface EnterprisePondStatus {
  risk: EnterprisePondRisk;
  doc: number;
  warnings: EnterpriseWarning[];
  missing: string[];
  performance: EnterpriseWarning[];
  readings: { label: string; value: number; unit: string; at: string }[];
  mortalityCount: number;
  mortalityPercent: number;
  mortalityBiomassKg: number;
  mortalityDate?: string;
  currentPopulation: number;
}

const getMbwAtDate = (pond: EnterprisePond, date?: string | null, explicitMbw?: unknown): number => {
  const recordedMbw = toFiniteNumber(explicitMbw);
  if (recordedMbw > 0) return recordedMbw;

  const relevantSampling = [...(pond.samplings || [])]
    .filter((sampling) => (!date || !sampling.date || sampling.date <= date))
    .filter((sampling) => toFiniteNumber(sampling.mbw ?? sampling.abw) > 0)
    .sort((first, second) => new Date(second.date || 0).getTime() - new Date(first.date || 0).getTime())[0];
  const samplingMbw = toFiniteNumber(relevantSampling?.mbw ?? relevantSampling?.abw);
  if (samplingMbw > 0) return samplingMbw;

  const latestValidMbw = toFiniteNumber(getLatestValidMbwSampling(pond)?.mbw);
  return latestValidMbw > 0 ? latestValidMbw : getPondInitialWeight(pond);
};

const WATER_RISK_IDS = new Set<OrsonRiskId>([
  'temperature_stress', 'field_nh3', 'field_tan_stress', 'nitrite_elevated', 'low_alkalinity', 'salinity_change',
  'low_do',
  'ammonia_elevated',
  'abnormal_shrimp_behaviour',
  'heavy_rain_low_do',
  'high_sludge_load',
  'surface_scum_observed',
  'unsafe_ph',
  'low_do_high_temperature',
  'low_do_high_tan',
  'high_ph_high_tan',
  'nh3_elevated',
  'high_nitrite_low_do',
  'low_alkalinity_high_ph_swing',
  'do_decline',
  'ph_instability',
  'salinity_shock',
  'lab_report_risk',
]);

const ORSON_TRANSLATION_CODES: Partial<Record<OrsonRiskId, EnterpriseWarningTranslationCode>> = {
  low_do: 'low_do',
  unsafe_ph: 'unsafe_ph',
  ph_instability: 'ph_swing',
};

const getOrsonEnterpriseWarningCode = (finding: OrsonRiskFinding): EnterpriseWarning['code'] => {
  if (finding.id === 'ph_instability') return 'ph_swing';
  return finding.id === 'cross_parameter_risk'
    ? `cross_parameter_risk:${finding.title}`
    : finding.id;
};

const getOrsonWarningDestination = (finding: OrsonRiskFinding): EnterpriseWarning['destination'] => {
  if (WATER_RISK_IDS.has(finding.id)) return 'water_quality';
  if (finding.id === 'cross_parameter_risk' && /water|oxygen|pH|TAN|nitrite|alkalinity/i.test(finding.title)) {
    return 'water_quality';
  }
  return 'pond_details';
};

const mergeEnterpriseWarnings = (
  existing: EnterpriseWarning[],
  findings: OrsonRiskFinding[],
): EnterpriseWarning[] => {
  const merged = new Map<EnterpriseWarning['code'], EnterpriseWarning>();
  existing.forEach((warning) => merged.set(warning.code, warning));

  findings
    .filter((finding) => finding.severity === 'warning' || finding.severity === 'critical')
    .forEach((finding) => {
      const code = getOrsonEnterpriseWarningCode(finding);
      const current = merged.get(code);
      if (current) {
        if (finding.severity === 'critical') merged.set(code, { ...current, severity: 'critical' });
        return;
      }
      merged.set(code, {
        code,
        translationCode: ORSON_TRANSLATION_CODES[finding.id],
        label: finding.summary,
        displayValues: finding.displayValues,
        observedAt: finding.measurementEvidence?.[0]?.measuredAt || finding.eventDate,
        recommendation: finding.recommendation,
        severity: finding.severity === 'critical' ? 'critical' : 'warning',
        destination: getOrsonWarningDestination(finding),
      });
    });

  return Array.from(merged.values()).sort((first, second) => {
    if (first.severity === second.severity) return 0;
    return first.severity === 'critical' ? -1 : 1;
  });
};

// Keep all source codes for analysis. Show one explanation for a combined oxygen event.
export function visiblePondAlerts(warnings: EnterpriseWarning[]) {
  const heat = warnings.find(w => w.code === 'low_do_high_temperature');
  const oxygen = warnings.find(w => w.code === 'low_do');
  if (!oxygen) return warnings;
  return warnings.filter(w => {
    if (w.code === 'do_decline' && heat?.severity === 'critical') return false;
    if (!heat || heat.severity !== 'critical') return true;
    return w.code !== 'temperature_stress' && w.code !== 'low_do';
  });
}

export const getEnterprisePondStatus = (
  pond: EnterprisePond,
  timeZone?: string,
  asOf?: Date,
): EnterprisePondStatus => {
  const now = asOf ?? new Date();
  const today = getFarmDateKey(now, timeZone);
  const normalized = normalizePondData(pond, { now, timeZone });
  const metrics = calculatePondMetrics(normalized);
  const report = analyzePondRisks(metrics, now);
  const water = currentWater(metrics, now);
  const missing: string[] = [];
  if (!water.oxygen.length) missing.push('DO');
  if (!water.ph.length) missing.push('pH');
  if (water.ammonia && !['TAN', 'TAN-N', 'NH3', 'NH3-N'].includes(water.ammoniaBasis)) missing.push('TAN-N / NH3-N / NH3');
  if (water.nitrite && !['NO2', 'NO2-N', 'NO2 as N'].includes(water.nitriteBasis || '')) missing.push('NO2 / NO2-N');

  const readings = [
    ...water.oxygen.map(m => ({ label: m.key === 'doMorning' ? 'DO AM' : 'DO PM', value: m.value, unit: 'mg/L', at: m.at })),
    ...water.ph.map(m => ({ label: m.key === 'phMorning' ? 'pH AM' : 'pH PM', value: m.value, unit: '', at: m.at })),
    ...water.temps.map(m => ({ label: m.key === 'temperatureC' ? 'T' : m.key === 'temperatureMorningC' ? 'T AM' : 'T PM', value: m.value, unit: '°C', at: m.at })),
  ];
  const warnings: EnterpriseWarning[] = [];
  const day = metrics.dailyRecords14d.find(d => d.date === today);
  const yesterday = metrics.dailyRecords14d.find(d => d.date === shiftDateKey(today, -1));
  const earlier = metrics.dailyRecords14d.find(d => d.date === shiftDateKey(today, -2));
  const mortalityCount = Math.max(0, day?.mortalityCount ?? 0);
  const recovered = Math.max(0, day?.mortalityObservedCount ?? 0);
  const population = calculatePondMetricsWithHarvest(pond, timeZone, { now }).currentPopulation;
  const beforeLoss = population + mortalityCount + recovered;
  const mortalityPercent = beforeLoss > 0 && (population > 0 || toFiniteNumber(pond.initialPopulation) > 0)
    ? mortalityCount / beforeLoss * 100 : 0;
  if (mortalityCount > 0) {
    const rising = earlier?.mortalityCount != null && yesterday?.mortalityCount != null
      && earlier.mortalityCount < yesterday.mortalityCount && yesterday.mortalityCount < mortalityCount;
    warnings.push({
      displayValues: { count: mortalityCount, rising },
      code: 'mortality', translationCode: 'mortality', observedAt: today,
      label: `Estimated loss today: ${mortalityCount}${mortalityPercent ? ' (' + mortalityPercent.toFixed(2) + '%)' : ''}.${rising ? ' Increasing for two consecutive days.' : ''}`,
      recommendation: 'Verify the daily count, oxygen and feeding response.',
      severity: mortalityPercent >= 1 ? 'critical' : 'warning', destination: 'pond_details',
      value: mortalityPercent, unit: '%',
    });
  }
  if (recovered > 0) warnings.push({
    displayValues: { count: recovered },
    code: 'recovered', severity: 'warning', observedAt: today, destination: 'pond_details',
    label: `Recovered today: ${recovered} dead shrimp. Total loss is unknown.`,
    recommendation: 'Inspect the pond and compare recovered counts with previous days.',
  });
  if (day?.feedingResponse === 'weak') warnings.push({
    code: 'weak_appetite', severity: 'warning', observedAt: today, destination: 'pond_details',
    label: 'Weak feeding response recorded.', recommendation: 'Check feed trays, oxygen and shrimp behaviour.',
  });
  // Keep efficiency concerns visible without presenting them as acute pond stress.
  const production = (f: OrsonRiskFinding) => ['high_fcr', 'slow_growth', 'feed_pressure_high', 'feed_pressure_low', 'biomass_model_disagreement'].includes(f.id)
    || (f.id === 'cross_parameter_risk' && f.supportingMetricKeys?.includes('mbw'));
  const performance = mergeEnterpriseWarnings([], report.findings.filter(f => production(f) && !f.isHistorical)
    .map(f => f.severity === 'watch' ? { ...f, severity: 'warning' as const } : f));
  const active = mergeEnterpriseWarnings(warnings, report.findings.filter(f => !production(f) && f.id !== 'mortality_spike'));
  const mortalityRecord = pond.mortalityRecords?.find(r => normalizeFarmDateKey(r.date, timeZone) === today && r.observationType !== 'observed_recovered');
  return {
    risk: active.some(warning => warning.severity === 'critical') ? 'high-risk'
      : active.length ? 'warning' : missing.length ? 'unknown' : 'stable',
    doc: getPondCurrentDoc(pond, timeZone, now),
    warnings: active, missing, performance, readings,
    mortalityCount, mortalityPercent,
    mortalityBiomassKg: mortalityCount * getMbwAtDate(pond, today, mortalityRecord?.mbwAtRecord) / 1000,
    mortalityDate: mortalityCount || recovered ? today : undefined,
    currentPopulation: population,
  };
};

export const sortFarmBlocks = (blocks: FarmBlock[]): FarmBlock[] => {
  if (blocks.length < 2) return [...blocks];
  const options = { numeric: true, sensitivity: 'base' } as const;
  let compare: (a: string, b: string) => number;
  try {
    compare = new Intl.Collator(undefined, options).compare;
  } catch {
    compare = (a, b) => a.localeCompare(b, undefined, options);
  }
  return [...blocks].sort((first, second) => compare(first.name, second.name));
};

export const getAssignedEnterpriseBlockIds = (
  blocks: FarmBlock[],
  userId?: string | null,
): Set<string> => new Set(
  userId
    ? blocks
      .filter((block) => block.assignedTechnicianId === userId)
      .map((block) => block.id)
    : [],
);

export const filterEnterpriseRecordsForUser = <T extends EnterpriseBlockLinkedRecord>(
  records: T[],
  options: {
    businessSize?: string | null;
    role?: string | null;
    userId?: string | null;
    blocks: FarmBlock[];
  },
): T[] => {
  if (options.businessSize !== 'enterprise' || options.role !== 'technician') return records;

  const assignedBlockIds = getAssignedEnterpriseBlockIds(options.blocks, options.userId);
  if (assignedBlockIds.size === 0) return [];
  return records.filter((record) => (
    typeof record.blockId === 'string' && assignedBlockIds.has(record.blockId)
  ));
};

export const canManageEnterpriseFarmCycle = (
  businessSize?: string | null,
  role?: string | null,
): boolean => (
  businessSize !== 'enterprise'
  || role === 'owner'
  || role === 'co-owner'
);

export const isEnterpriseOwner = (businessSize?: string, role?: string): boolean => (
  businessSize === 'enterprise' && (role === 'owner' || role === 'co-owner')
);
