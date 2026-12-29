const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const { loadModule } = require('../../scripts/test-module.cjs');
const {
  getFarmCacheKey,
  getFarmCacheMetaKey,
  getFarmStartupPreviewKey,
  getPendingSyncKey,
} = require('../../shared/farmCache.ts');

function createHookRunner() {
  const slots = [];
  let cursor = 0;
  let pending = [];
  let renderHook;
  let value;
  const same = (a, b) => a && b && a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      slots[i] ||= {
        value: typeof initial === 'function' ? initial() : initial,
        set(next) {
          const v = typeof next === 'function' ? next(slots[i].value) : next;
          if (!Object.is(v, slots[i].value)) {
            slots[i].value = v;
          }
        },
      };
      return [slots[i].value, slots[i].set];
    },
    useRef(initial) {
      const i = cursor++;
      return (slots[i] ||= { current: initial });
    },
    useCallback(fn, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) slots[i] = { deps, fn };
      return slots[i].fn;
    },
    useEffect(fn, deps) {
      const i = cursor++;
      if (!same(slots[i]?.deps, deps)) {
        const prior = slots[i];
        slots[i] = { deps };
        pending.push(() => {
          prior?.cleanup?.();
          slots[i].cleanup = fn();
        });
      }
    },
  };
  function render() {
    cursor = 0;
    value = renderHook();
    const effects = pending;
    pending = [];
    effects.forEach((fn) => fn());
  }
  return {
    react,
    mount(fn) {
      renderHook = fn;
      render();
      return value;
    },
    unmount() {
      slots.forEach((slot) => slot?.cleanup?.());
    },
  };
}

const normalizePondLifecycle = (p) => ({
  ...p,
  samplings: Array.isArray(p.samplings) ? p.samplings : [],
  mortalityRecords: Array.isArray(p.mortalityRecords) ? p.mortalityRecords : [],
  supplier: p.supplier || p.plSupplier || '',
  plSupplier: p.plSupplier || p.supplier || '',
  pondCycleId: p.pondCycleId || p.id,
  cycleStatus: p.cycleStatus === 'ended' ? 'ended' : 'active',
  cycleStartedAt: p.cycleStartedAt || p.docStart || '',
  cycleStartMode: p.cycleStartMode || 'new',
});

function makeDataset(pondCount = 40) {
  const cycles = [
    {
      id: 'cycle-1',
      cycleName: 'Cycle 1',
      status: 'active',
      blockIds: ['b1'],
      blockNames: ['Block 1'],
      plannedPondIds: [],
      assignedTechnicianId: null,
      plannedStartDate: '2026-05-01',
      createdAt: { seconds: 1777593600, nanoseconds: 0 },
    },
  ];
  const physicalPonds = [];
  const ponds = [];
  for (let i = 1; i <= pondCount; i += 1) {
    physicalPonds.push({
      id: `phys-${i}`,
      pondName: `A-${i}`,
      pondArea: 2500,
      blockId: 'b1',
      blockName: 'Block 1',
      status: 'active',
      activePondId: `pond-${i}`,
      createdAt: { seconds: 1777593600 + i, nanoseconds: 0 },
    });
    ponds.push(normalizePondLifecycle({
      id: `pond-${i}`,
      pondName: `A-${i}`,
      pondArea: 2500,
      blockId: 'b1',
      blockName: 'Block 1',
      density: 120,
      initialPopulation: 300000,
      docStart: '2026-05-01',
      supplier: 'CP Prima',
      plSupplier: 'CP Prima',
      initialWeight: 0.01,
      samplings: [
        { id: `s-${i}-1`, date: '2026-05-10', mbw: 2.5, mortality: 0, feed: 20 },
      ],
      mortalityRecords: [],
      totalHarvestedBiomass: 0,
      totalHarvestedPopulation: 0,
      totalHarvestedFeed: 0,
      partialHarvestCount: 0,
      finalHarvestDates: [],
      postHarvestBaselineDate: null,
      postHarvestRemainingBiomass: null,
      postHarvestRemainingPopulation: null,
      postHarvestReferenceSamplingId: null,
      postHarvestReferenceSamplingDate: null,
      postHarvestReferenceMbw: null,
      cycleId: 'cycle-1',
      cycleName: 'Cycle 1',
      pondCycleId: `pond-${i}`,
      cycleStatus: 'active',
      cycleStartedAt: '2026-05-01',
      cycleStartMode: 'new',
    }));
  }
  const harvestRecords = [
    {
      id: 'harv-1',
      date: '2026-06-15',
      cycleId: 'cycle-1',
      cycleName: 'Cycle 1',
      ponds: [{ pondId: 'pond-1', pondName: 'A-1', harvestType: 'partial', biomass: '500', size: '60', price: '65000' }],
    },
  ];
  return { cycles, physicalPonds, ponds, harvestRecords };
}

function createHarness() {
  const storage = new Map();
  const secure = new Map();
  const writes = [];
  const timers = new Map();
  let timerId = 0;
  let nowMs = 1_780_000_000_000;

  let pondState = {
    ponds: [],
    physicalPonds: [],
    cycles: [],
    harvestRecords: [],
    currentCompanyId: undefined,
    currentTimeZone: 'Asia/Jakarta',
    farmCacheUserId: undefined,
    farmCacheStatus: 'idle',
    lastFarmCacheUpdate: undefined,
  };
  const pondStore = {
    getState: () => pondState,
    setState: (patch) => {
      const next = typeof patch === 'function' ? patch(pondState) : patch;
      pondState = { ...pondState, ...next };
    },
  };

  const FakeDate = class extends Date {
    constructor(...args) {
      super(...(args.length ? args : [nowMs]));
    }
    static now() {
      return nowMs;
    }
  };

  const globals = {
    __DEV__: false,
    Date: FakeDate,
    console: { log() {}, error() {} },
    setTimeout(fn, delay) {
      const id = ++timerId;
      timers.set(id, { fn, delay });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };

  const protectedStorage = loadModule('app/services/protectedStorage.ts', {
    '@react-native-async-storage/async-storage': {
      getItem: async (k) => storage.get(k) ?? null,
      setItem: async (k, v) => {
        writes.push({ key: k, bytes: v.length });
        storage.set(k, v);
      },
      removeItem: async (k) => {
        storage.delete(k);
      },
      getAllKeys: async () => [...storage.keys()],
      multiRemove: async (keys) => keys.forEach((k) => storage.delete(k)),
    },
    'expo-crypto': { getRandomBytesAsync: async (n) => new Uint8Array(randomBytes(n)) },
    'expo-secure-store': {
      isAvailableAsync: async () => true,
      getItemAsync: async (k) => secure.get(k) ?? null,
      setItemAsync: async (k, v) => {
        secure.set(k, v);
      },
      deleteItemAsync: async (k) => {
        secure.delete(k);
      },
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
    },
    'react-native': { Platform: { OS: 'android' } },
  }, globals);

  const farmCache = loadModule('app/services/farmCache.ts', {
    '../store/pondStore': { usePondStore: pondStore, normalizePondLifecycle },
    './protectedStorage': protectedStorage,
  }, globals);

  const incrementalSync = loadModule('shared/incrementalSync.ts', {}, globals);

  const syncReconciliation = loadModule('app/services/firebaseSync/syncReconciliation.ts', {
    '../../store/pondStore': { usePondStore: pondStore, normalizePondLifecycle },
    '../farmCache': farmCache,
  }, globals);

  function mountListeners({ userId, companyId, pendingChanges = [], offlineMutations = [] }) {
    const h = createHookRunner();
    const listeners = [];
    const queries = [];
    let syncStatus = {};
    const runtime = {
      activeCompanyId: companyId,
      activeUserId: userId,
      user: { uid: userId },
      company: { id: companyId },
      setSyncStatus: (update) => {
        syncStatus = typeof update === 'function' ? update(syncStatus) : update;
      },
    };
    const queue = {
      pendingChangesRef: { current: pendingChanges },
      pendingStorageReady: true,
    };
    const { useSyncListeners } = loadModule('app/services/firebaseSync/useSyncListeners.ts', {
      react: h.react,
      '@/config/firebase': { db: {} },
      '../../../shared/incrementalSync': incrementalSync,
      'firebase/firestore': {
        collection: (_db, ...parts) => ({ path: parts.join('/') }),
        query: (target, ...constraints) => {
          const q = { path: target.path, constraints };
          queries.push(q);
          return q;
        },
        orderBy: (...args) => ({ orderBy: args }),
        where: (...args) => ({ where: args }),
        Timestamp: { fromMillis: (ms) => ({ ms }) },
        onSnapshot: (target, _options, onNext) => {
          listeners.push({ target, onNext });
          return () => {};
        },
      },
      '../../store/pondStore': { usePondStore: pondStore, normalizePondLifecycle },
      '../farmCache': farmCache,
      '../offlineWorkspace': { listOfflineMutations: async () => offlineMutations },
      './syncReconciliation': syncReconciliation,
    }, globals);

    h.mount(() => useSyncListeners(runtime, queue));
    const getListener = (name) => listeners.find((l) => l.target.path.endsWith(`/${name}`));
    const getQuery = (name) => queries.find((q) => q.path.endsWith(`/${name}`));
    return {
      unmount: () => h.unmount(),
      listeners,
      queries,
      getListener,
      getQuery,
      queue,
      getSyncStatus: () => syncStatus,
    };
  }

  async function flushDebounceTimers() {
    const entries = [...timers.entries()];
    timers.clear();
    for (const [, entry] of entries) {
      entry.fn();
    }
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
  }

  return {
    storage,
    secure,
    writes,
    timers,
    pondStore,
    protectedStorage,
    farmCache,
    mountListeners,
    flushDebounceTimers,
    getState: () => pondState,
    advanceNow: (ms) => {
      nowMs += ms;
      return nowMs;
    },
    getNow: () => nowMs,
  };
}

const makeSnapshot = (docs, fromCache) => ({
  metadata: { fromCache },
  forEach: (fn) => docs.forEach((doc) => fn({ id: doc.id, data: () => doc })),
});

test('warm reconnect with 0 changed docs spaced >300ms apart does 0 full-farm re-encryptions and 0 full-array JSON.stringify, while updating and hydrating lastSyncedAt', async () => {
  const h = createHarness();
  const userId = 'user-1';
  const companyId = 'comp-1';
  const data = makeDataset(40);
  const fullKey = getFarmCacheKey(userId, companyId);
  const metaKey = getFarmCacheMetaKey(userId, companyId);
  const previewKey = getFarmStartupPreviewKey(userId, companyId);

  h.farmCache.enableFarmCacheForUser(userId);
  const initialSyncedAt = h.getNow();
  h.pondStore.setState({
    ...data,
    currentCompanyId: companyId,
    farmCacheUserId: userId,
    farmCacheStatus: 'ready',
    lastFarmCacheUpdate: initialSyncedAt,
  });
  h.farmCache.scheduleFarmCachePersist(userId, companyId, h.getState(), initialSyncedAt);
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  assert.equal(h.storage.has(fullKey), true);
  assert.equal(h.storage.has(metaKey), false);

  // Advance 2 hours (still within 12h incremental sync window) and hydrate from disk.
  h.advanceNow(2 * 60 * 60 * 1000);
  const hit = await h.farmCache.hydrateFarmCache(userId, companyId, 'Asia/Jakarta');
  assert.equal(hit, true);
  assert.equal(h.getState().lastFarmCacheUpdate, initialSyncedAt);
  const hydratedPondsRef = h.getState().ponds;

  // Clear write log and spy on JSON.stringify to guarantee no full pond-array serialization occurs.
  h.writes.length = 0;
  const origStringify = JSON.stringify;
  let fullPondArrayStringifyCalls = 0;
  JSON.stringify = function spyStringify(value, ...rest) {
    if (Array.isArray(value) && value.length >= 40 && value[0]?.pondName) {
      fullPondArrayStringifyCalls += 1;
    }
    return origStringify.call(this, value, ...rest);
  };

  try {
    const mounted = h.mountListeners({ userId, companyId });
    // All 3 delta collections attached with updatedAt >= cursor.
    for (const col of ['cycles', 'physicalPonds', 'ponds']) {
      assert.ok(mounted.getQuery(col).constraints.some((c) => c.where && c.where[0] === 'updatedAt'));
    }

    // 1. Local cache snapshots (fromCache: true) with 0 changed docs.
    mounted.getListener('cycles').onNext(makeSnapshot([], true));
    mounted.getListener('physicalPonds').onNext(makeSnapshot([], true));
    await mounted.getListener('ponds').onNext(makeSnapshot([], true));
    mounted.getListener('harvestRecords').onNext(makeSnapshot(data.harvestRecords, true));
    await h.flushDebounceTimers();
    assert.equal(h.writes.length, 0);
    assert.equal(h.getState().ponds, hydratedPondsRef);

    // 2. Authoritative snapshots (fromCache: false) arriving >300ms apart on slow 3G/4G network.
    const reconnectSyncedAt = h.advanceNow(400);
    mounted.getListener('cycles').onNext(makeSnapshot([], false));
    await h.flushDebounceTimers();

    h.advanceNow(400);
    mounted.getListener('physicalPonds').onNext(makeSnapshot([], false));
    await h.flushDebounceTimers();

    h.advanceNow(400);
    await mounted.getListener('ponds').onNext(makeSnapshot([], false));
    await h.flushDebounceTimers();

    h.advanceNow(400);
    mounted.getListener('harvestRecords').onNext(makeSnapshot(data.harvestRecords, false));
    await h.flushDebounceTimers();

    mounted.unmount();

    assert.equal(fullPondArrayStringifyCalls, 0);
    assert.equal(h.getState().ponds, hydratedPondsRef);
    assert.equal(h.writes.filter((w) => w.key === fullKey).length, 0);
    assert.equal(h.writes.filter((w) => w.key === previewKey).length, 0);
    const metaWrites = h.writes.filter((w) => w.key === metaKey);
    assert.equal(metaWrites.length, 1);
    assert.ok(metaWrites[0].bytes < 1024);
    assert.ok(h.getState().lastFarmCacheUpdate >= reconnectSyncedAt);
  } finally {
    JSON.stringify = origStringify;
  }

  // Next launch hydrates the full farm AND the updated freshness timestamp from metaKey.
  h.pondStore.setState({
    ponds: [],
    physicalPonds: [],
    cycles: [],
    harvestRecords: [],
    farmCacheStatus: 'idle',
    lastFarmCacheUpdate: undefined,
  });
  const secondHit = await h.farmCache.hydrateFarmCache(userId, companyId, 'Asia/Jakarta');
  assert.equal(secondHit, true);
  assert.equal(h.getState().ponds.length, 40);
  assert.ok(h.getState().lastFarmCacheUpdate > initialSyncedAt);
});

test('legacy farm cache without companion meta key hydrates identically', async () => {
  const h = createHarness();
  const userId = 'user-legacy';
  const companyId = 'comp-legacy';
  const data = makeDataset(5);
  const syncedAt = h.getNow();

  h.farmCache.enableFarmCacheForUser(userId);
  h.farmCache.scheduleFarmCachePersist(userId, companyId, { ...data, currentTimeZone: 'Asia/Jakarta' }, syncedAt);
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  assert.equal(h.storage.has(getFarmCacheMetaKey(userId, companyId)), false);

  const hit = await h.farmCache.hydrateFarmCache(userId, companyId, 'Asia/Jakarta');
  assert.equal(hit, true);
  assert.equal(h.getState().ponds.length, 5);
  assert.equal(h.getState().cycles.length, 1);
  assert.equal(h.getState().harvestRecords.length, 1);
  assert.equal(h.getState().lastFarmCacheUpdate, syncedAt);
});

test('actual doc changes (edit, create, delete on full sync) persist encrypted farmCache while unchanged overlap echo skips re-encryption', async () => {
  const h = createHarness();
  const userId = 'user-1';
  const companyId = 'comp-1';
  const data = makeDataset(10);
  const fullKey = getFarmCacheKey(userId, companyId);

  h.farmCache.enableFarmCacheForUser(userId);
  const t0 = h.getNow();
  h.farmCache.scheduleFarmCachePersist(userId, companyId, { ...data, currentTimeZone: 'Asia/Jakarta' }, t0);
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  await h.farmCache.hydrateFarmCache(userId, companyId, 'Asia/Jakarta');

  const mounted = h.mountListeners({ userId, companyId });
  // First authoritative empty snapshot settles freshness.
  await mounted.getListener('ponds').onNext(makeSnapshot([], false));
  await h.flushDebounceTimers();
  h.writes.length = 0;

  // 1. Unchanged overlap echo of pond-1 does 0 full-farm writes.
  const pondsBeforeEcho = h.getState().ponds;
  await mounted.getListener('ponds').onNext(makeSnapshot([data.ponds[0]], false));
  await h.flushDebounceTimers();
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 0);
  assert.equal(h.getState().ponds, pondsBeforeEcho);

  // 2. Edited pond with a new sampling updates store and persists encrypted farmCache.
  const editedPond1 = {
    ...data.ponds[0],
    samplings: [
      ...data.ponds[0].samplings,
      { id: 's-new-1', date: '2026-05-20', mbw: 7.4, mortality: 0, feed: 35 },
    ],
  };
  await mounted.getListener('ponds').onNext(makeSnapshot([editedPond1], false));
  await h.flushDebounceTimers();
  assert.equal(h.getState().ponds.find((p) => p.id === 'pond-1').samplings.length, 2);
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 1);

  // 3. New pond added updates store and persists encrypted farmCache.
  h.writes.length = 0;
  const newPond = { ...data.ponds[0], id: 'pond-11', pondName: 'A-11', pondCycleId: 'pond-11' };
  await mounted.getListener('ponds').onNext(makeSnapshot([newPond], false));
  await h.flushDebounceTimers();
  assert.equal(h.getState().ponds.length, 11);
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 1);
  mounted.unmount();

  // 4. Full sync (>12h stale cache) reconciles a deleted pond and persists encrypted farmCache.
  h.advanceNow(13 * 60 * 60 * 1000);
  h.writes.length = 0;
  const fullMounted = h.mountListeners({ userId, companyId });
  assert.equal(fullMounted.getQuery('ponds').constraints.some((c) => c.where), false);
  const withoutLastPond = h.getState().ponds.slice(0, 10);
  await fullMounted.getListener('ponds').onNext(makeSnapshot(withoutLastPond, false));
  await h.flushDebounceTimers();
  assert.equal(h.getState().ponds.length, 10);
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 1);
  fullMounted.unmount();
});

test('logout and farm removal clear companion meta key while preserving pending work', async () => {
  const h = createHarness();
  const userId = 'user-logout';
  const companyId = 'comp-logout';
  const fullKey = getFarmCacheKey(userId, companyId);
  const metaKey = getFarmCacheMetaKey(userId, companyId);
  const previewKey = getFarmStartupPreviewKey(userId, companyId);
  const pendingKey = getPendingSyncKey(userId, companyId);

  h.farmCache.enableFarmCacheForUser(userId);
  const data = makeDataset(3);
  h.farmCache.scheduleFarmCachePersist(userId, companyId, { ...data, currentTimeZone: 'Asia/Jakarta' }, h.getNow());
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  h.farmCache.scheduleFarmCacheFreshnessPersist(userId, companyId, h.advanceNow(5000));
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  await h.protectedStorage.writeProtectedItem(userId, pendingKey, '[{"id":"op-1"}]');

  assert.equal(h.storage.has(fullKey), true);
  assert.equal(h.storage.has(metaKey), true);
  assert.equal(h.storage.has(previewKey), true);
  assert.equal(h.storage.has(pendingKey), true);

  // Logout (preservePendingWork = true) clears cache + meta + preview, keeps pending queue.
  await h.farmCache.clearUserFarmCaches(userId, true);
  assert.equal(h.storage.has(fullKey), false);
  assert.equal(h.storage.has(metaKey), false);
  assert.equal(h.storage.has(previewKey), false);
  assert.equal(h.storage.has(pendingKey), true);

  // Re-enable and verify removeFarmCache also clears metaKey cleanly.
  h.farmCache.enableFarmCacheForUser(userId);
  h.farmCache.scheduleFarmCachePersist(userId, companyId, { ...data, currentTimeZone: 'Asia/Jakarta' }, h.getNow());
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  h.farmCache.scheduleFarmCacheFreshnessPersist(userId, companyId, h.advanceNow(5000));
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  assert.equal(h.storage.has(metaKey), true);

  await h.farmCache.removeFarmCache(userId, companyId);
  assert.equal(h.storage.has(fullKey), false);
  assert.equal(h.storage.has(metaKey), false);
  assert.equal(h.storage.has(previewKey), false);
  assert.equal(h.storage.has(pendingKey), true);
});

test('offline dropped connection preserves hydrated ponds and pending edits, then recovers cleanly on reconnect', async () => {
  const h = createHarness();
  const userId = 'user-offline';
  const companyId = 'comp-offline';
  const data = makeDataset(6);
  const fullKey = getFarmCacheKey(userId, companyId);

  h.farmCache.enableFarmCacheForUser(userId);
  const t0 = h.getNow();
  h.farmCache.scheduleFarmCachePersist(userId, companyId, { ...data, currentTimeZone: 'Asia/Jakarta' }, t0);
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  await h.farmCache.hydrateFarmCache(userId, companyId, 'Asia/Jakarta');

  // Simulate stale cache (>12h, full query) coming up offline: empty fromCache snapshot must NOT wipe hydrated ponds.
  h.advanceNow(13 * 60 * 60 * 1000);
  h.writes.length = 0;
  const offlinePending = [
    {
      id: 'op-offline-sampling',
      type: 'sampling',
      action: 'create',
      pondId: 'pond-1',
      samplingId: 's-offline-1',
      timestamp: h.getNow(),
      data: { id: 's-offline-1', date: '2026-05-25', mbw: 8.8, mortality: 0, feed: 40 },
    },
  ];
  const offlineMounted = h.mountListeners({ userId, companyId, pendingChanges: offlinePending });
  await offlineMounted.getListener('ponds').onNext(makeSnapshot([], true));
  await h.flushDebounceTimers();
  assert.equal(h.getState().ponds.length, 6);
  assert.equal(h.writes.length, 0);

  // Connection recovers: authoritative server snapshot arrives with a remote edit on pond-2;
  // offline pending sampling on pond-1 stays overlaid and full cache persists.
  const remotePonds = data.ponds.map((p) => (
    p.id === 'pond-2' ? { ...p, pondName: 'A-2 Remote' } : p
  ));
  await offlineMounted.getListener('ponds').onNext(makeSnapshot(remotePonds, false));
  await h.flushDebounceTimers();

  assert.equal(h.getState().ponds.length, 6);
  assert.equal(h.getState().ponds.find((p) => p.id === 'pond-2').pondName, 'A-2 Remote');
  assert.ok(h.getState().ponds.find((p) => p.id === 'pond-1').samplings.some((s) => s.id === 's-offline-1'));
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 1);
  offlineMounted.unmount();

  // Subsequent warm reconnect with 0 changed docs (and empty pending queue) stays at 0 full-farm writes.
  h.advanceNow(60_000);
  h.writes.length = 0;
  const warmMounted = h.mountListeners({ userId, companyId, pendingChanges: [] });
  await warmMounted.getListener('ponds').onNext(makeSnapshot([], false));
  await h.flushDebounceTimers();
  assert.equal(h.writes.filter((w) => w.key === fullKey).length, 0);
  assert.equal(h.writes.filter((w) => w.key === getFarmCacheMetaKey(userId, companyId)).length, 1);
  warmMounted.unmount();
});

const userId = 'history-user';
const companyId = 'history-farm';
const fullKey = getFarmCacheKey(userId, companyId);
const previewKey = getFarmStartupPreviewKey(userId, companyId);

async function warmHistory(count, pondCount = 2) {
  const h = createHarness();
  const data = makeDataset(pondCount);
  for (const pond of data.ponds) {
    pond.samplings = Array.from({ length: 90 }, (_, i) => ({
      ...pond.samplings[0], id: 'sampling-' + i, population: 300000, survivalRate: 99, biomass: 750,
    }));
  }
  const records = Array.from({ length: count }, (_, i) => ({
    id: 'history-' + i,
    date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
    cycleId: 'closed', cycleName: 'Closed',
    ponds: [{ pondId: 'former', biomass: String(i) }],
  }));
  h.farmCache.enableFarmCacheForUser(userId);
  h.farmCache.scheduleFarmCachePersist(userId, companyId, {
    ...data, harvestRecords: records, currentTimeZone: 'Asia/Jakarta',
  }, h.getNow());
  await h.farmCache.flushFarmCachePersist(userId, companyId);
  const read = async (key) => JSON.parse(await h.protectedStorage.readProtectedItem(userId, key));
  const original = (await read(fullKey)).data;
  assert.deepEqual(original.harvestRecords, records.slice(-25));
  h.advanceNow(60_000);
  assert.ok(await h.farmCache.hydrateFarmCache(userId, companyId));
  h.writes.length = 0;
  const mounted = h.mountListeners({ userId, companyId });
  const receive = (rows, cached = false) => mounted.getListener('harvestRecords').onNext(makeSnapshot(rows, cached));
  const fullWrites = () => h.writes.filter(w => w.key === fullKey);
  return { h, records, mounted, receive, fullWrites, read, original };
}

for (const [pondCount, count] of [[2, 25], [2, 26], [40, 80], [250, 500]]) {
  test(`warm harvest history with ${pondCount} ponds and ${count} records keeps the disk selection`, async t => {
    const { h, records, mounted, receive, fullWrites, read, original } = await warmHistory(count, pondCount);
    const started = performance.now();
    receive(records);
    await h.flushDebounceTimers();
    t.diagnostic(`${(performance.now() - started).toFixed(2)} ms, ${fullWrites()[0]?.bytes ?? 0} full cache bytes`);
    assert.deepEqual(JSON.parse(JSON.stringify(h.getState().harvestRecords)), records);
    assert.deepEqual((await read(fullKey)).data, original);
    assert.equal(fullWrites().length, 0);
    if (count > 25) assert.equal((await read(previewKey)).savedAt, h.getNow());
    assert.ok(await h.farmCache.hydrateFarmCache(userId, companyId));
    assert.equal(h.getState().lastFarmCacheUpdate, h.getNow());
    mounted.unmount();
  });
}

test('delayed reconnect updates older history in memory and persists changes at the cutoff', async () => {
  const { h, records, mounted, receive, fullWrites, read, original } = await warmHistory(27);
  h.advanceNow(13 * 60 * 60 * 1000);
  receive([], true);
  await h.flushDebounceTimers();
  assert.equal(h.getState().harvestRecords.length, 25);
  assert.equal(h.writes.length, 0);
  receive(records, true);
  await h.flushDebounceTimers();
  assert.equal(h.getState().harvestRecords.length, 27);
  assert.equal((await read(previewKey)).savedAt, h.getState().lastFarmCacheUpdate);
  h.advanceNow(6000);
  const edited = [{ ...records[0], cycleName: 'Updated' }, ...records.slice(1)];
  receive(edited);
  await h.flushDebounceTimers();
  assert.equal(h.getState().harvestRecords[0].cycleName, 'Updated');
  assert.equal((await read(previewKey)).savedAt, h.getNow());
  receive(edited.slice(1));
  await h.flushDebounceTimers();
  assert.equal(h.getState().harvestRecords.length, 26);
  assert.equal(fullWrites().length, 0);
  assert.deepEqual((await read(fullKey)).data, original);
  const deleted = edited.slice(1, -1);
  receive(deleted);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 1);
  assert.deepEqual((await read(fullKey)).data.harvestRecords, deleted);
  mounted.unmount();
});

for (const [name, change] of [
  ['active cycle', rows => { rows[0].cycleId = 'cycle-1'; }],
  ['active pond', rows => { rows[0].ponds[0].pondId = 'pond-1'; }],
  ['nested edit', rows => { rows[1].ponds[0].biomass = '200'; }],
  ['same-date order', rows => { rows[1].date = rows[2].date; [rows[1], rows[2]] = [rows[2], rows[1]]; }],
]) {
  test(`retained harvest change persists for ${name}`, async () => {
    const { h, records, mounted, receive, fullWrites, read } = await warmHistory(26);
    change(records);
    receive(records);
    await h.flushDebounceTimers();
    assert.equal(fullWrites().length, 1);
    assert.deepEqual((await read(fullKey)).data.harvestRecords, name.startsWith('active') ? records : records.slice(1));
    mounted.unmount();
  });
}

test('pending full save and pending harvest overlay survive history expansion', async () => {
  const { h, records, mounted, receive, fullWrites, read } = await warmHistory(26);
  h.farmCache.scheduleFarmCachePersist(userId, companyId, h.getState(), h.getNow());
  receive(records);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 1);
  assert.ok(await h.farmCache.hydrateFarmCache(userId, companyId));
  const updated = { ...records.at(-1), cycleName: 'Pending' };
  mounted.queue.pendingChangesRef.current = [{ type: 'harvest', action: 'update', data: updated }];
  receive(records);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 2);
  assert.deepEqual((await read(fullKey)).data.harvestRecords.at(-1), updated);
  mounted.unmount();
});

test('retry after failed write cannot reuse stale selection, and detached listeners cannot recreate removed data', async () => {
  const { h, records, mounted, receive, fullWrites, read } = await warmHistory(26);
  const write = h.protectedStorage.writeProtectedItem;
  h.protectedStorage.writeProtectedItem = async () => { throw new Error('storage unavailable'); };
  receive(records.slice(0, -1));
  await assert.rejects(h.farmCache.flushFarmCachePersist(userId, companyId), /storage unavailable/);
  h.protectedStorage.writeProtectedItem = write;
  receive(records);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 1);
  assert.deepEqual((await read(fullKey)).data.harvestRecords, records.slice(1));
  await h.farmCache.removeFarmCache(userId, companyId);
  h.pondStore.setState({ farmCacheUserId: 'other' });
  receive([]);
  mounted.unmount();
  h.pondStore.setState({ farmCacheUserId: userId });
  receive([]);
  await h.flushDebounceTimers();
  assert.equal(h.storage.has(fullKey), false);
  assert.equal(h.getState().harvestRecords.length, 26);
});

test('pending Firestore writes and unsaved pond changes force a full save', async () => {
  const { h, records, mounted, receive, fullWrites, read } = await warmHistory(26);
  const snapshot = makeSnapshot(records, false);
  snapshot.metadata.hasPendingWrites = true;
  mounted.getListener('harvestRecords').onNext(snapshot);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 1);
  assert.ok(await h.farmCache.hydrateFarmCache(userId, companyId));
  h.pondStore.setState({ ponds: h.getState().ponds.map(p => ({ ...p, pondName: 'Edited' })) });
  receive(records);
  await h.flushDebounceTimers();
  assert.equal(fullWrites().length, 2);
  assert.equal((await read(fullKey)).data.ponds[0].pondName, 'Edited');
  mounted.unmount();
});

test('a retained edit queued behind a delayed metadata write wins', async () => {
  const { h, records, mounted, receive, read, fullWrites } = await warmHistory(26);
  const write = h.protectedStorage.writeProtectedItem;
  let release;
  const delay = new Promise(resolve => { release = resolve; });
  h.protectedStorage.writeProtectedItem = async (...args) => {
    if (args[1] === getFarmCacheMetaKey(userId, companyId)) await delay;
    await write(...args);
  };
  receive(records);
  const first = h.farmCache.flushFarmCachePersist(userId, companyId);
  h.advanceNow(1000);
  const changed = records.slice(1);
  changed[0] = { ...changed[0], cycleName: 'New' };
  receive(changed);
  const second = h.farmCache.flushFarmCachePersist(userId, companyId);
  assert.equal(h.writes.length, 0);
  release();
  await Promise.all([first, second]);
  assert.equal(fullWrites().length, 1);
  assert.deepEqual((await read(fullKey)).data.harvestRecords, changed);
  assert.equal((await read(previewKey)).savedAt, h.getNow());
  mounted.unmount();
});
