import { getFarmDateKey } from '../../../shared/farmDate';
import { getEnterprisePondStatus, type EnterprisePond, type EnterprisePondStatus } from '../../../shared/enterpriseBlocks';
import type { calculateWebPondMetrics } from '../../../shared/webPondOverview';

export type WebPondOverview = {
  metrics: ReturnType<typeof calculateWebPondMetrics>;
  previous: { currentBiomass: number; adjustedSR: number; currentPopulation: number };
  enterpriseStatus: EnterprisePondStatus;
  date: string;
  operationalDate: string;
};

export function getWebPondStatus(pond: EnterprisePond & { webOverview?: WebPondOverview }, timeZone?: string) {
  const snapshot = pond.webOverview;
  if (!snapshot?.enterpriseStatus) return getEnterprisePondStatus(pond, timeZone);
  if (snapshot.date === getFarmDateKey(new Date(), timeZone)) return snapshot.enterpriseStatus;
  // Compact snapshots lack history. Wait for the new farm day to load.
  return {
    ...snapshot.enterpriseStatus, risk: 'unknown' as const, warnings: [], missing: ['DO', 'pH'],
    performance: [], readings: [], mortalityCount: 0, mortalityPercent: 0, mortalityBiomassKg: 0, mortalityDate: undefined,
  };
}
