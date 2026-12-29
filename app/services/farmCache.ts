import {
  FARM_CACHE_VERSION,
  createAuthBootstrapSnapshot,
  createFarmCacheFreshnessMeta,
  createFarmCacheSnapshot,
  getAuthBindingKey,
  getAuthBootstrapKey,
  getFarmCacheKey,
  getFarmCacheMetaKey,
  getFarmStartupPreviewKey,
  parseAuthBindingSnapshot,
  parseAuthBootstrapSnapshot,
  parseFarmCacheFreshnessMeta,
  parseFarmCacheSnapshot,
  type AuthBootstrapSnapshot,
} from '../../shared/farmCache';
import { areCollectionsEqual } from '../../shared/incrementalSync';
import { createFarmStartupPreview, parseFarmStartupPreview } from '../../shared/farmStartupPreview';
import {
  normalizePondLifecycle,
  usePondStore,
  type FarmCycle,
  type HarvestRecord,
  type PhysicalPond,
  type Pond,
} from '../store/pondStore';
import {
  clearProtectedStorageForUser,
  enableProtectedStorageForUser,
  readProtectedItem,
  removeProtectedItem,
  writeProtectedItem,
} from './protectedStorage';

interface FarmStateForCache {
  ponds: Pond[];
  physicalPonds: PhysicalPond[];
  cycles: FarmCycle[];
  harvestRecords: HarvestRecord[];
  currentTimeZone?: string;
}

interface PendingFarmCacheWrite {
  timer: ReturnType<typeof setTimeout>;
  userId: string;
  companyId: string;
  state: FarmStateForCache;
  harvestOnly: boolean;
  lastSyncedAt?: number;
}

interface PendingFarmCacheFreshnessWrite {
  timer: ReturnType<typeof setTimeout>;
  userId: string;
  companyId: string;
  lastSyncedAt: number;
}

const pendingWrites = new Map<string, PendingFarmCacheWrite>();
const pendingFreshnessWrites = new Map<string, PendingFarmCacheFreshnessWrite>();
const inFlightCacheWrites = new Map<string, Promise<void>>();

// Keep only the last known disk selection, without retaining a departed farm.
// Store updates replace arrays. A different reference requires a full save.
type DiskSelection = Omit<FarmStateForCache, 'ponds'> & { key: string };
let diskSelections = new WeakMap<Pond[], DiskSelection>();

// Cached access is gated by Firebase's locally restored UID. A remote membership
// revocation can only be enforced after reconnecting; permission denial then clears
// both memory and the scoped cache.

const logCache = (message: string): void => {
  if (__DEV__) console.log(`[FarmCache] ${message}`);
};

const clearPendingWrite = (key: string): void => {
  const pending = pendingWrites.get(key);
  if (pending) clearTimeout(pending.timer);
  pendingWrites.delete(key);
};

const clearPendingFreshnessWrite = (key: string): void => {
  const pending = pendingFreshnessWrites.get(key);
  if (pending) clearTimeout(pending.timer);
  pendingFreshnessWrites.delete(key);
};

export const enableFarmCacheForUser = (userId: string): void => {
  enableProtectedStorageForUser(userId);
};

const selectHarvestRecordsForCache = (state: FarmStateForCache): HarvestRecord[] => {
  const activeCycleIds = new Set(
    state.cycles.filter((cycle) => cycle.status !== 'closed').map((cycle) => cycle.id),
  );
  const activePondIds = new Set(
    state.ponds.filter((pond) => pond.cycleStatus !== 'ended').map((pond) => pond.id),
  );
  const currentRecords = state.harvestRecords.filter((record) =>
    Boolean(record.cycleId && activeCycleIds.has(record.cycleId))
    || record.ponds.some((pond) => activePondIds.has(pond.pondId)),
  );
  const recentRecords = [...state.harvestRecords]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-25);
  const selectedIds = new Set([...currentRecords, ...recentRecords].map((record) => record.id));
  return state.harvestRecords.filter((record) => selectedIds.has(record.id));
};

export const beginFarmCacheHydration = (userId: string, companyId: string, timeZone?: string): void => {
  usePondStore.setState({
    ponds: [],
    physicalPonds: [],
    cycles: [],
    harvestRecords: [],
    currentCompanyId: companyId,
    currentTimeZone: timeZone,
    farmCacheUserId: userId,
    farmCacheStatus: 'hydrating',
    lastFarmCacheUpdate: undefined,
  });
};

export const hydrateFarmCache = async (
  userId: string,
  companyId: string,
  fallbackTimeZone?: string,
  isCurrent = () => true,
): Promise<boolean> => {
  if (!isCurrent()) return false;
  beginFarmCacheHydration(userId, companyId, fallbackTimeZone);
  diskSelections = new WeakMap();
  const key = getFarmCacheKey(userId, companyId);
  const selections = inFlightCacheWrites.has(key) ? undefined : diskSelections;
  const metaKey = getFarmCacheMetaKey(userId, companyId);

  try {
    const [raw, rawMeta] = await Promise.all([
      readProtectedItem(userId, key),
      readProtectedItem(userId, metaKey).catch(() => null),
    ]);
    if (!isCurrent()) return false;
    const snapshot = raw ? parseFarmCacheSnapshot(raw, userId, companyId) : null;
    const currentState = usePondStore.getState();
    if (currentState.currentCompanyId !== companyId || currentState.farmCacheUserId !== userId) return false;

    if (!snapshot) {
      const removals: Promise<void>[] = [];
      if (raw) removals.push(removeProtectedItem(key));
      if (rawMeta) removals.push(removeProtectedItem(metaKey));
      if (removals.length > 0) await Promise.all(removals);
      if (!isCurrent()) return false;
      usePondStore.setState({ farmCacheStatus: 'miss' });
      logCache(raw ? `invalid cache removed for ${companyId}` : `cache miss for ${companyId}`);
      return false;
    }

    const freshnessMeta = rawMeta ? parseFarmCacheFreshnessMeta(rawMeta, userId, companyId) : null;
    if (rawMeta && !freshnessMeta) {
      void removeProtectedItem(metaKey).catch(() => undefined);
    }
    const baseLastUpdate = snapshot.lastSyncedAt || snapshot.cachedAt;
    const lastFarmCacheUpdate = freshnessMeta && freshnessMeta.lastSyncedAt > baseLastUpdate
      ? freshnessMeta.lastSyncedAt
      : baseLastUpdate;

    const ponds = (snapshot.data.ponds as Pond[]).map(normalizePondLifecycle);
    const data = {
      physicalPonds: snapshot.data.physicalPonds as PhysicalPond[],
      cycles: snapshot.data.cycles as FarmCycle[],
      harvestRecords: snapshot.data.harvestRecords as HarvestRecord[],
      currentTimeZone: snapshot.data.currentTimeZone || fallbackTimeZone,
    };
    selections?.set(ponds, { key, ...data, currentTimeZone: snapshot.data.currentTimeZone });
    usePondStore.setState({
      ponds,
      ...data,
      currentCompanyId: companyId,
      farmCacheUserId: userId,
      farmCacheStatus: 'ready',
      lastFarmCacheUpdate,
    });
    logCache(`cache hit for ${companyId}; age ${Math.max(0, Math.round((Date.now() - snapshot.cachedAt) / 60000))}m`);
    return true;
  } catch (error) {
    console.error('[FarmCache] hydration failed:', error);
    if (!isCurrent()) return false;
    await Promise.all([
      removeProtectedItem(key),
      removeProtectedItem(metaKey),
    ]).catch(() => undefined);
    const currentState = usePondStore.getState();
    if (isCurrent() && currentState.currentCompanyId === companyId && currentState.farmCacheUserId === userId) {
      usePondStore.setState({ farmCacheStatus: 'miss' });
    }
    return false;
  }
};

export const loadFarmStartupPreview = async (userId: string, companyId: string) => {
  try {
    const raw = await readProtectedItem(userId, getFarmStartupPreviewKey(userId, companyId));
    return raw ? parseFarmStartupPreview(raw, userId, companyId) : null;
  } catch (error) {
    // An unreadable projection must never prevent reading the full offline cache.
    console.error('[FarmCache] startup preview unavailable:', error);
    return null;
  }
};

const writeFarmCache = async (
  userId: string,
  companyId: string,
  state: FarmStateForCache,
  lastSyncedAt: number | undefined,
  harvestOnly: boolean,
): Promise<void> => {
  const key = getFarmCacheKey(userId, companyId);
  const pending = inFlightCacheWrites.get(key);
  const save = async () => {
    const { ponds, physicalPonds, cycles, currentTimeZone } = state;
    const harvestRecords = selectHarvestRecordsForCache(state);
    const disk = harvestOnly && diskSelections.get(ponds);
    let savedAt: number;
    if (disk && disk.key === key && disk.physicalPonds === physicalPonds && disk.cycles === cycles
      && disk.currentTimeZone === currentTimeZone && lastSyncedAt
      && areCollectionsEqual(disk.harvestRecords, harvestRecords)) {
      savedAt = lastSyncedAt;
      const meta = createFarmCacheFreshnessMeta(userId, companyId, lastSyncedAt);
      await writeProtectedItem(userId, getFarmCacheMetaKey(userId, companyId), JSON.stringify(meta));
    } else {
      // Only hydration proves a snapshot exists. Protected writes can be unavailable.
      diskSelections = new WeakMap();
      const data = { ponds, physicalPonds, cycles, harvestRecords, currentTimeZone };
      const snapshot = createFarmCacheSnapshot(userId, companyId, data, { lastSyncedAt });
      await writeProtectedItem(userId, key, JSON.stringify(snapshot));
      savedAt = lastSyncedAt ?? snapshot.cachedAt;
    }
    try {
      const preview = createFarmStartupPreview(userId, companyId, state.ponds, savedAt);
      await writeProtectedItem(userId, getFarmStartupPreviewKey(userId, companyId), JSON.stringify(preview));
    } catch (error) {
      console.error('[FarmCache] startup preview persistence failed:', error);
    }
    logCache(`persisted ${companyId}`);
  };
  // Keep full and preview writes ordered; revocation waits for any in-flight save.
  const write = pending ? pending.catch(() => undefined).then(save) : save();
  inFlightCacheWrites.set(key, write);
  try {
    await write;
  } finally {
    if (inFlightCacheWrites.get(key) === write) inFlightCacheWrites.delete(key);
  }
};

const writeFarmCacheFreshness = async (
  userId: string,
  companyId: string,
  lastSyncedAt: number,
): Promise<void> => {
  const key = getFarmCacheKey(userId, companyId);
  const metaKey = getFarmCacheMetaKey(userId, companyId);
  const pending = inFlightCacheWrites.get(key);
  const save = async () => {
    const meta = createFarmCacheFreshnessMeta(userId, companyId, lastSyncedAt);
    await writeProtectedItem(userId, metaKey, JSON.stringify(meta));
    logCache(`persisted freshness for ${companyId}`);
  };
  const write = pending ? pending.catch(() => undefined).then(save) : save();
  inFlightCacheWrites.set(key, write);
  try {
    await write;
  } finally {
    if (inFlightCacheWrites.get(key) === write) inFlightCacheWrites.delete(key);
  }
};

export const scheduleFarmCachePersist = (
  userId: string,
  companyId: string,
  state: FarmStateForCache,
  lastSyncedAt?: number,
  source: 'full' | 'harvest' = 'full',
): void => {
  const key = getFarmCacheKey(userId, companyId);
  const harvestOnly = source === 'harvest' && (pendingWrites.get(key)?.harvestOnly ?? true);
  const priorFreshness = pendingFreshnessWrites.get(key);
  clearPendingWrite(key);
  clearPendingFreshnessWrite(key);
  const effectiveLastSyncedAt = lastSyncedAt ?? priorFreshness?.lastSyncedAt;
  const pending: PendingFarmCacheWrite = {
    userId,
    companyId,
    state,
    harvestOnly,
    lastSyncedAt: effectiveLastSyncedAt,
    timer: setTimeout(() => {
      pendingWrites.delete(key);
      void writeFarmCache(pending.userId, pending.companyId, pending.state, pending.lastSyncedAt, pending.harvestOnly).catch((error) => {
        console.error('[FarmCache] persistence failed:', error);
      });
    }, 300),
  };
  pendingWrites.set(key, pending);
};

export const scheduleFarmCacheFreshnessPersist = (
  userId: string,
  companyId: string,
  lastSyncedAt: number,
): void => {
  if (typeof lastSyncedAt !== 'number' || !Number.isFinite(lastSyncedAt) || lastSyncedAt <= 0) return;
  const key = getFarmCacheKey(userId, companyId);
  const pendingFull = pendingWrites.get(key);
  if (pendingFull) {
    pendingFull.lastSyncedAt = Math.max(pendingFull.lastSyncedAt ?? 0, lastSyncedAt);
    return;
  }
  const prior = pendingFreshnessWrites.get(key);
  clearPendingFreshnessWrite(key);
  const effectiveLastSyncedAt = Math.max(prior?.lastSyncedAt ?? 0, lastSyncedAt);
  const pending: PendingFarmCacheFreshnessWrite = {
    userId,
    companyId,
    lastSyncedAt: effectiveLastSyncedAt,
    timer: setTimeout(() => {
      pendingFreshnessWrites.delete(key);
      void writeFarmCacheFreshness(pending.userId, pending.companyId, pending.lastSyncedAt).catch((error) => {
        console.error('[FarmCache] freshness persistence failed:', error);
      });
    }, 300),
  };
  pendingFreshnessWrites.set(key, pending);
};

export const flushFarmCachePersist = async (userId: string, companyId: string): Promise<void> => {
  const key = getFarmCacheKey(userId, companyId);
  const pending = pendingWrites.get(key);
  if (pending) {
    clearPendingWrite(key);
    clearPendingFreshnessWrite(key);
    await writeFarmCache(pending.userId, pending.companyId, pending.state, pending.lastSyncedAt, pending.harvestOnly);
    return;
  }
  const pendingFreshness = pendingFreshnessWrites.get(key);
  if (!pendingFreshness) return;
  clearPendingFreshnessWrite(key);
  await writeFarmCacheFreshness(pendingFreshness.userId, pendingFreshness.companyId, pendingFreshness.lastSyncedAt);
};

export const removeFarmCache = async (userId: string, companyId: string): Promise<void> => {
  const key = getFarmCacheKey(userId, companyId);
  clearPendingWrite(key);
  clearPendingFreshnessWrite(key);
  diskSelections = new WeakMap();
  await inFlightCacheWrites.get(key)?.catch(() => undefined);
  await Promise.all([
    removeProtectedItem(key),
    removeProtectedItem(getFarmCacheMetaKey(userId, companyId)),
    removeProtectedItem(getFarmStartupPreviewKey(userId, companyId)),
  ]);
};

export const clearUserFarmCaches = async (userId: string, preservePendingWork = false): Promise<void> => {
  for (const [key, pending] of pendingWrites) {
    if (pending.userId === userId) clearPendingWrite(key);
  }
  for (const [key, pending] of pendingFreshnessWrites) {
    if (pending.userId === userId) clearPendingFreshnessWrite(key);
  }
  diskSelections = new WeakMap();
  await clearProtectedStorageForUser(userId, preservePendingWork);
};

export const persistAuthBootstrap = async (
  userId: string,
  companyId: string,
  user: Record<string, unknown>,
  company: Record<string, unknown>,
): Promise<void> => {
  const snapshot = createAuthBootstrapSnapshot(userId, companyId, user, company);
  await Promise.all([
    writeProtectedItem(
      userId,
      getAuthBootstrapKey(userId, companyId),
      JSON.stringify(snapshot),
    ),
    writeProtectedItem(
      userId,
      getAuthBindingKey(userId),
      JSON.stringify({ version: FARM_CACHE_VERSION, userId, companyId }),
    ),
  ]);
};

export const loadCompanyAuthBootstrap = async (
  userId: string,
  companyId: string,
): Promise<AuthBootstrapSnapshot | null> => {
  try {
    const key = getAuthBootstrapKey(userId, companyId);
    const raw = await readProtectedItem(userId, key);
    const snapshot = raw ? parseAuthBootstrapSnapshot(raw, userId, companyId) : null;
    if (raw && !snapshot) await removeProtectedItem(key);
    return snapshot;
  } catch (error) {
    console.error('[FarmCache] auth bootstrap read failed:', error);
    await removeProtectedItem(getAuthBootstrapKey(userId, companyId)).catch(() => undefined);
    return null;
  }
};

export const loadActiveAuthBootstrap = async (userId: string): Promise<AuthBootstrapSnapshot | null> => {
  try {
    const bindingKey = getAuthBindingKey(userId);
    const rawBinding = await readProtectedItem(userId, bindingKey);
    const binding = rawBinding ? parseAuthBindingSnapshot(rawBinding, userId) : null;
    if (!binding) {
      if (rawBinding) await removeProtectedItem(bindingKey);
      return null;
    }
    return loadCompanyAuthBootstrap(userId, binding.companyId);
  } catch (error) {
    console.error('[FarmCache] active auth binding read failed:', error);
    await removeProtectedItem(getAuthBindingKey(userId)).catch(() => undefined);
    return null;
  }
};

export const removeAuthBootstrap = async (userId: string, companyId: string): Promise<void> => {
  // A dangling binding is a cache miss. Don't remove a newer farm's active binding
  // if the account switched while this old farm's records were being deleted.
  await removeProtectedItem(getAuthBootstrapKey(userId, companyId));
};
