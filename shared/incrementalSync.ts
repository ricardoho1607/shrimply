export const INCREMENTAL_SYNC_MAX_AGE_MS = 12 * 60 * 60 * 1000;
export const INCREMENTAL_SYNC_OVERLAP_MS = 60 * 1000;

export interface IncrementalSyncEligibility {
  farmCacheStatus?: string | null;
  lastFarmCacheUpdate?: number | null;
  cachedCount: number;
  nowMs?: number;
}

/**
 * Returns the Firestore `updatedAt >= cursorMs` boundary when the local farm cache is
 * warm and recent enough to use delta sync safely. Returns `null` when a full
 * collection reconciliation should run instead (first launch, empty cache, or >12h old).
 */
export const getIncrementalSyncCursorMs = ({
  farmCacheStatus,
  lastFarmCacheUpdate,
  cachedCount,
  nowMs = Date.now(),
}: IncrementalSyncEligibility): number | null => {
  if (farmCacheStatus !== 'ready') return null;
  if (cachedCount <= 0) return null;
  if (typeof lastFarmCacheUpdate !== 'number' || !Number.isFinite(lastFarmCacheUpdate) || lastFarmCacheUpdate <= 0) {
    return null;
  }
  const ageMs = nowMs - lastFarmCacheUpdate;
  if (ageMs < -5 * 60 * 1000 || ageMs > INCREMENTAL_SYNC_MAX_AGE_MS) {
    return null;
  }
  return Math.max(0, lastFarmCacheUpdate - INCREMENTAL_SYNC_OVERLAP_MS);
};

export const mergeIncrementalCollection = <T extends { id: string }>(
  existing: T[],
  incoming: T[],
  sortFn?: (a: T, b: T) => number,
): T[] => {
  const byId = new Map<string, T>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  const merged = Array.from(byId.values());
  if (sortFn) merged.sort(sortFn);
  return merged;
};

export const getTimestampSortMs = (value: unknown): number => {
  if (!value) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'object') {
    const ts = value as { toMillis?: () => number; toDate?: () => Date; seconds?: number };
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.toDate === 'function') return ts.toDate().getTime();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  }
  return 0;
};
