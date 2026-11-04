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
  return pond.webOverview?.enterpriseStatus || getEnterprisePondStatus(pond, timeZone);
}
