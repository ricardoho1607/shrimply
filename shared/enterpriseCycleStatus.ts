import type { EnterprisePond, EnterprisePondStatus } from './enterpriseBlocks';
import { getPondCurrentDoc } from './pondCalculations';

export interface EnterprisePondWithOverview extends Pick<
  EnterprisePond,
  'docStart' | 'baselineDate' | 'baselineDoc' | 'finalHarvestDates'
> {
  webOverview?: {
    enterpriseStatus?: Pick<EnterprisePondStatus, 'doc'> | null;
  } | null;
}

export function buildActiveEnterprisePondStatusMap<
  P extends Pick<EnterprisePond, 'id' | 'cycleStatus'>,
>(
  ponds: readonly P[],
  getStatus: (pond: P) => EnterprisePondStatus,
): Map<string, EnterprisePondStatus> {
  const statusByPond = new Map<string, EnterprisePondStatus>();
  for (const pond of ponds) {
    if (pond.cycleStatus === 'ended') continue;
    statusByPond.set(pond.id, getStatus(pond));
  }
  return statusByPond;
}

export function resolveSelectedEnterprisePond<
  P extends Pick<EnterprisePond, 'id'>,
>(
  selectedPond: P | null,
  ponds: readonly P[],
): P | null {
  if (!selectedPond) return null;
  return ponds.find((pond) => pond.id === selectedPond.id) ?? null;
}

export function resolveSelectedEnterprisePondStatus<
  P extends Pick<EnterprisePond, 'id' | 'cycleStatus'>,
>(
  selectedPond: P | null,
  ponds: readonly P[],
  statusByPond: ReadonlyMap<string, EnterprisePondStatus>,
  getStatus: (pond: P) => EnterprisePondStatus,
): EnterprisePondStatus | undefined {
  const currentPond = resolveSelectedEnterprisePond(selectedPond, ponds);
  if (!currentPond) return undefined;
  return statusByPond.get(currentPond.id) ?? getStatus(currentPond);
}

export function getEnterprisePondDoc(
  pond: EnterprisePondWithOverview,
  timeZone?: string,
  asOf?: Date,
): number {
  const overviewDoc = pond.webOverview?.enterpriseStatus?.doc;
  if (typeof overviewDoc === 'number' && Number.isFinite(overviewDoc)) {
    return overviewDoc;
  }
  return getPondCurrentDoc(pond, timeZone, asOf);
}
