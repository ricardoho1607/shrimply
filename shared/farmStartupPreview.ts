import { isCompanyProfileComplete, type CompanyProfileLike } from './onboarding';
import type { AuthBootstrapSnapshot } from './farmCache';
import { createPondNameComparator } from './pondNameSort';

const VERSION = 1;
const MAX_PONDS = 12;
const MAX_NAME_LENGTH = 100;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type SourcePond = { id: string; pondName: string; pondArea?: number; cycleStatus?: string };
type PondPreviewRow = { id: string; name: string; area?: number };

export interface FarmStartupPreviewSnapshot {
  version: typeof VERSION;
  userId: string;
  companyId: string;
  savedAt: number;
  activePondCount: number;
  ponds: PondPreviewRow[];
}

export type FarmStartupPreview = FarmStartupPreviewSnapshot & { companyName: string };

export function createFarmStartupPreview(
  userId: string,
  companyId: string,
  ponds: readonly SourcePond[],
  savedAt: number,
): FarmStartupPreviewSnapshot {
  const active = ponds.filter(pond => pond.cycleStatus !== 'ended');
  return {
    version: VERSION, userId, companyId, savedAt, activePondCount: active.length,
    ponds: active
      .filter(pond => typeof pond.pondName === 'string' && pond.pondName.trim())
      .sort(createPondNameComparator())
      .slice(0, MAX_PONDS)
      .map(pond => ({
        id: pond.id,
        name: pond.pondName.trim().slice(0, MAX_NAME_LENGTH),
        ...(typeof pond.pondArea === 'number' && Number.isFinite(pond.pondArea) && pond.pondArea > 0
          ? { area: pond.pondArea } : {}),
      })),
  };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function parseFarmStartupPreview(
  raw: string,
  userId: string,
  companyId: string,
  now = Date.now(),
): FarmStartupPreviewSnapshot | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data) || data.version !== VERSION || data.userId !== userId || data.companyId !== companyId
      || typeof data.savedAt !== 'number' || !Number.isFinite(data.savedAt)
      || data.savedAt <= 0 || data.savedAt > now || now - data.savedAt > MAX_AGE_MS
      || !Array.isArray(data.ponds) || data.ponds.length === 0 || data.ponds.length > MAX_PONDS
      || typeof data.activePondCount !== 'number' || !Number.isSafeInteger(data.activePondCount)
      || data.activePondCount < data.ponds.length) return null;

    const rows: PondPreviewRow[] = [];
    const ids = new Set<string>();
    for (const row of data.ponds) {
      if (!isObject(row) || typeof row.id !== 'string' || !row.id || ids.has(row.id)
        || typeof row.name !== 'string' || !row.name.trim() || row.name.length > MAX_NAME_LENGTH
        || (row.area !== undefined && (typeof row.area !== 'number' || !Number.isFinite(row.area) || row.area <= 0))) {
        return null;
      }
      ids.add(row.id);
      rows.push({ id: row.id, name: row.name, area: row.area });
    }
    return { version: VERSION, userId, companyId, savedAt: data.savedAt, activePondCount: data.activePondCount, ponds: rows };
  } catch {
    return null;
  }
}

// Only restore this early view for the device's same verified farm owner.
// Staff and buyer views still need the regular auth and scope resolution.
export function canPreviewFarmStartup(
  bootstrap: AuthBootstrapSnapshot,
  identity: { uid: string; emailVerified: boolean },
): boolean {
  const { user, company, userId, companyId } = bootstrap;
  return identity.emailVerified && identity.uid === userId && user.uid === userId
    && user.companyId === companyId && company.id === companyId
    && user.role === 'owner' && user.hasCompletedSetup === true && user.founderAccessSuspended !== true
    && company.ownerId === userId && company.farmType !== 'buyer'
    && isCompanyProfileComplete(company as CompanyProfileLike);
}
