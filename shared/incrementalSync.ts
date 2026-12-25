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

const isJsonOmittedValue = (value: unknown): boolean =>
  value === undefined || typeof value === 'function' || typeof value === 'symbol';

const normalizeComparableValue = (value: unknown): unknown => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value !== null && typeof value === 'object') {
    const timestamp = value as { toMillis?: () => number; toJSON?: () => unknown };
    if (typeof timestamp.toMillis === 'function') {
      const milliseconds = timestamp.toMillis();
      return {
        seconds: Math.floor(milliseconds / 1000),
        nanoseconds: Math.floor((milliseconds % 1000) * 1_000_000),
      };
    }
    if (typeof timestamp.toJSON === 'function') {
      return timestamp.toJSON();
    }
  }
  return value;
};

export const areRecordsEqual = (left: unknown, right: unknown): boolean => {
  const a = normalizeComparableValue(left);
  const b = normalizeComparableValue(right);
  if (Object.is(a, b)) return true;
  if (typeof a === 'number' && typeof b === 'number' && a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      const itemA = isJsonOmittedValue(a[index]) ? null : a[index];
      const itemB = isJsonOmittedValue(b[index]) ? null : b[index];
      if (!areRecordsEqual(itemA, itemB)) return false;
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  let countA = 0;
  for (let index = 0; index < keysA.length; index += 1) {
    const key = keysA[index];
    const valueA = objA[key];
    if (isJsonOmittedValue(valueA)) continue;
    countA += 1;
    const valueB = objB[key];
    if (isJsonOmittedValue(valueB) || !areRecordsEqual(valueA, valueB)) return false;
  }
  let countB = 0;
  for (let index = 0; index < keysB.length; index += 1) {
    if (!isJsonOmittedValue(objB[keysB[index]])) countB += 1;
  }
  return countA === countB;
};

export const areCollectionsEqual = <T extends { id: string }>(
  current: readonly T[],
  next: readonly T[],
): boolean => {
  if (current === next) return true;
  if (current.length !== next.length) return false;
  for (let index = 0; index < current.length; index += 1) {
    const currentItem = current[index];
    const nextItem = next[index];
    if (Object.is(currentItem, nextItem)) continue;
    if (currentItem.id !== nextItem.id) return false;
    if (!areRecordsEqual(currentItem, nextItem)) return false;
  }
  return true;
};

export interface IncrementalMergeResult<T> {
  items: T[];
  changed: boolean;
}

export const mergeIncrementalCollectionWithDiff = <T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[],
  sortFn?: (a: T, b: T) => number,
): IncrementalMergeResult<T> => {
  if (incoming.length === 0) {
    return { items: existing as T[], changed: false };
  }
  const indexById = new Map<string, number>();
  for (let index = 0; index < existing.length; index += 1) {
    indexById.set(existing[index].id, index);
  }
  let next: T[] | null = null;
  for (let index = 0; index < incoming.length; index += 1) {
    const doc = incoming[index];
    const existingIndex = indexById.get(doc.id);
    if (existingIndex === undefined) {
      if (!next) next = existing.slice();
      indexById.set(doc.id, next.length);
      next.push(doc);
    } else {
      const currentDoc = (next ?? existing)[existingIndex];
      if (!areRecordsEqual(currentDoc, doc)) {
        if (!next) next = existing.slice();
        next[existingIndex] = doc;
      }
    }
  }
  if (!next) {
    return { items: existing as T[], changed: false };
  }
  if (sortFn && next.length > 1) {
    next.sort(sortFn);
  }
  return { items: next, changed: true };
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
