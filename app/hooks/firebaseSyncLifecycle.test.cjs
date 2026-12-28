const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../../scripts/test-module.cjs');
const { getPendingSyncKey } = require('../../shared/farmCache.ts');

const folder = 'app/services/firebaseSync/';
const plain = value => JSON.parse(JSON.stringify(value));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const operation = id => ({ id, type: 'sampling', action: 'create', pondId: 'pond', samplingId: id, timestamp: 1, data: { id, date: '2026-10-13', mbw: 10, feed: 0 } });

// Run the actual hooks, including effects and cleanup, with deterministic storage/network boundaries.
function hooks() {
  const slots = [];
  let cursor = 0, pending = [], dirty = false, mounted = true, renderHook, value;
  const same = (a, b) => a && b && a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  const react = {
    useState(initial) {
      const i = cursor++;
      slots[i] ||= { value: typeof initial === 'function' ? initial() : initial, set(next) { const v = typeof next === 'function' ? next(slots[i].value) : next; if (!Object.is(v, slots[i].value)) { slots[i].value = v; dirty = true; } } };
      return [slots[i].value, slots[i].set];
    },
    useRef(initial) { const i = cursor++; return slots[i] ||= { current: initial }; },
    useCallback(fn, deps) { const i = cursor++; if (!same(slots[i]?.deps, deps)) slots[i] = { deps, fn }; return slots[i].fn; },
    useEffect(fn, deps) { const i = cursor++; if (!same(slots[i]?.deps, deps)) { const prior = slots[i]; slots[i] = { deps }; pending.push(() => { prior?.cleanup?.(); slots[i].cleanup = fn(); }); } },
  };
  function render() { dirty = false; cursor = 0; value = renderHook(); const effects = pending; pending = []; effects.forEach(fn => fn()); }
  return {
    react,
    mount(fn) { renderHook = fn; render(); return value; },
    rerender() { if (mounted) render(); return value; },
    async settle() { for (let i = 0; i < 6; i++) { await new Promise(resolve => setImmediate(resolve)); if (dirty && mounted) render(); } return value; },
    unmount() { mounted = false; slots.forEach(slot => slot?.cleanup?.()); },
    get value() { return value; },
  };
}

function fixture({ stored = [], write = async () => {}, read, flushCache } = {}) {
  let state = { currentCompanyId: 'farm', farmCacheUserId: 'user', ponds: [{ id: 'pond', samplings: [] }], physicalPonds: [], cycles: [], harvestRecords: [] };
  const key = getPendingSyncKey('user', 'farm');
  const disk = new Map(stored === null ? [] : [[key, JSON.stringify(stored)]]), writes = [], timers = new Map();
  const cachePersists = [], cacheFlushes = [];
  let timerId = 0, status = {}, flushes = 0, setStateCalls = 0;
  const store = { getState: () => state, setState: update => { setStateCalls++; state = { ...state, ...(typeof update === 'function' ? update(state) : update) }; } };
  const runtime = { activeCompanyId: 'farm', activeUserId: 'user', user: { uid: 'user' }, company: { id: 'farm' }, isOnlineRef: { current: false }, syncPendingChangesRef: { current: () => { flushes++; } }, setSyncStatus(update) { status = update(status); } };
  const globals = { Error, __DEV__: false, console: { log() {}, error() {} }, setTimeout(fn, delay) { const id = ++timerId; timers.set(id, { fn, delay }); return id; }, clearTimeout(id) { timers.delete(id); } };
  const common = {
    '../../store/pondStore': { usePondStore: store, normalizePondLifecycle: x => x },
    '../farmCache': {
      scheduleFarmCachePersist(userId, companyId, snapshot, lastSyncedAt) { cachePersists.push({ userId, companyId, snapshot, lastSyncedAt }); },
      flushFarmCachePersist: async (userId, companyId) => { cacheFlushes.push({ userId, companyId }); if (flushCache) await flushCache(userId, companyId); },
    },
    '../offlineWorkspace': { listOfflineMutations: async () => [], requestOfflineMutationFlush() {} },
  };
  common['./syncReconciliation'] = loadModule(folder + 'syncReconciliation.ts', common, globals);
  const queueHooks = hooks();
  const { useSyncQueue } = loadModule(folder + 'useSyncQueue.ts', {
    ...common, react: queueHooks.react,
    '../protectedStorage': {
      readProtectedItem: async (user, storageKey) => read ? read(user, storageKey) : disk.get(storageKey),
      writeProtectedItem: async (user, storageKey, value) => { await write(value); disk.set(storageKey, value); writes.push({ user, storageKey, value }); },
      removeProtectedItem: async storageKey => { await write(null); disk.delete(storageKey); writes.push({ storageKey, value: null }); },
    },
  }, globals);
  queueHooks.mount(() => useSyncQueue(runtime));
  return { queueHooks, runtime, common, globals, disk, writes, timers, key, store, cachePersists, cacheFlushes,
    get queue() { return queueHooks.value; }, get state() { return state; }, get status() { return status; }, get flushes() { return flushes; }, get setStateCalls() { return setStateCalls; } };
}

test('cold restart restores the protected queue and replays sampling without inventory changes', async () => {
  const f = fixture({ stored: [operation('saved')] });
  await f.queueHooks.settle();
  assert.equal(f.queue.pendingStorageReady, true);
  assert.equal(f.queue.pendingIdentityRef.current, f.key);
  assert.deepEqual(plain(f.state.ponds[0].samplings), [operation('saved').data]);
  assert.equal(f.queue.pendingChanges.length, 1);
  assert.equal(f.writes.length, 0);
  f.queueHooks.unmount();
});

test('concurrent enqueues wait for protected storage and keep both changes before flushing', async () => {
  const gate = deferred(); let writes = 0;
  const f = fixture({ write: async () => { if (++writes === 1) await gate.promise; } });
  await f.queueHooks.settle(); f.runtime.isOnlineRef.current = true;
  let accepted = false;
  const first = f.queue.addPendingChange(operation('first')).then(result => { accepted = true; return result; });
  const second = f.queue.addPendingChange(operation('second'));
  await f.queueHooks.settle();
  assert.equal(accepted, false); assert.equal(f.flushes, 0);
  gate.resolve();
  assert.equal((await first).success, true); assert.equal((await second).success, true);
  assert.deepEqual(JSON.parse(f.disk.get(f.key)).map(x => x.id), ['first', 'second']);
  assert.equal(f.flushes, 1);
  f.queueHooks.unmount();
});

test('failed protected-storage writes reject acceptance and restore the previous queue', async () => {
  const f = fixture({ stored: [operation('previous')], write: async () => { throw new Error('Disk full'); } });
  await f.queueHooks.settle();
  const result = await f.queue.addPendingChange(operation('new'));
  assert.equal(result.success, false); assert.match(result.error, /Disk full/);
  assert.deepEqual(plain(f.queue.pendingChangesRef.current).map(x => x.id), ['previous']);
  assert.deepEqual(JSON.parse(f.disk.get(f.key)).map(x => x.id), ['previous']);
  f.queueHooks.unmount();
});

test('an unmounted queue rejects stale handlers even after the same account returns', async () => {
  const f = fixture(); await f.queueHooks.settle(); const save = f.queue.addPendingChange;
  f.queueHooks.unmount();
  const result = await save(operation('stale'));
  assert.equal(result.success, false);
  assert.equal(f.writes.length, 0);
});

test('a deferred restore cannot replay into another account after cleanup', async () => {
  const gate = deferred(); const f = fixture({ read: () => gate.promise });
  f.queueHooks.unmount(); f.store.setState({ currentCompanyId: 'other', farmCacheUserId: 'other-user' });
  gate.resolve(JSON.stringify([operation('stale')])); await f.queueHooks.settle();
  assert.equal(f.state.ponds[0].samplings.length, 0); assert.equal(f.writes.length, 0);
});

test('detached listeners ignore late snapshots, including returning to the same account', async () => {
  const f = fixture(); await f.queueHooks.settle();
  const h = hooks(), listeners = [], detached = [];
  const { useSyncListeners } = loadModule(folder + 'useSyncListeners.ts', {
    ...f.common, react: h.react, '@/config/firebase': { db: {} },
    'firebase/firestore': {
      collection: (_db, ...parts) => parts.join('/'), query: target => target, orderBy() {},
      onSnapshot: (target, _options, onNext) => { listeners.push({ target, onNext }); return () => detached.push(target); },
    },
  }, f.globals);
  h.mount(() => useSyncListeners(f.runtime, f.queue));
  assert.equal(listeners.length, 4);
  h.unmount();
  assert.equal(detached.length, 4);
  const cycles = listeners.find(x => x.target.endsWith('/cycles'));
  cycles.onNext({ metadata: { fromCache: false }, forEach: fn => fn({ id: 'stale', data: () => ({ cycleName: 'stale' }) }) });
  assert.equal(f.state.cycles.length, 0);
  f.queueHooks.unmount();
});

test('warm farm cache attaches updatedAt delta listeners and merges changed ponds without losing untouched cached ponds', async () => {
  const f = fixture(); await f.queueHooks.settle();
  const now = Date.now();
  f.store.setState({
    farmCacheStatus: 'ready',
    lastFarmCacheUpdate: now - 5 * 60 * 1000,
    ponds: [
      { id: 'pond-1', pondName: 'Pond 1', samplings: [] },
      { id: 'pond-2', pondName: 'Pond 2', samplings: [] },
    ],
    physicalPonds: [{ id: 'pp-1', pondName: 'Pond 1' }],
    cycles: [{ id: 'c-1', cycleName: 'Cycle 1' }],
  });
  const h = hooks(), queries = [], listeners = [];
  const { useSyncListeners } = loadModule(folder + 'useSyncListeners.ts', {
    ...f.common, react: h.react, '@/config/firebase': { db: {} },
    'firebase/firestore': {
      collection: (_db, ...parts) => ({ path: parts.join('/') }),
      query: (target, ...constraints) => { const q = { path: target.path, constraints }; queries.push(q); return q; },
      orderBy: (...args) => ({ orderBy: args }),
      where: (...args) => ({ where: args }),
      Timestamp: { fromMillis: (ms) => ({ ms }) },
      onSnapshot: (target, _options, onNext) => { listeners.push({ target, onNext }); return () => {}; },
    },
  }, f.globals);
  h.mount(() => useSyncListeners(f.runtime, f.queue));
  const pondsQuery = queries.find(q => q.path.endsWith('/ponds'));
  assert.ok(pondsQuery.constraints.some(c => c.where && c.where[0] === 'updatedAt' && c.where[1] === '>='));
  const pondsListener = listeners.find(l => l.target.path.endsWith('/ponds'));
  await pondsListener.onNext({
    metadata: { fromCache: false },
    forEach: fn => fn({ id: 'pond-2', data: () => ({ pondName: 'Pond 2 Updated', samplings: [] }) }),
  });
  assert.equal(f.state.ponds.length, 2);
  assert.equal(f.state.ponds.find(p => p.id === 'pond-1').pondName, 'Pond 1');
  assert.equal(f.state.ponds.find(p => p.id === 'pond-2').pondName, 'Pond 2 Updated');
  h.unmount();
  f.queueHooks.unmount();
});

function mountRetry(f, commit) {
  const h = hooks(); let network;
  const { useSyncRetry } = loadModule(folder + 'useSyncRetry.ts', {
    ...f.common, react: h.react,
    './networkStatus': { NetInfo: { addEventListener(callback) { network = callback; callback({ isConnected: false }); return () => { network = undefined; }; } } },
  }, f.globals);
  h.mount(() => useSyncRetry(f.runtime, f.queue, commit, { isOnline: false }));
  return { h, online: () => network({ isConnected: true, isInternetReachable: true }), offline: () => network({ isConnected: false }) };
}

test('reconnect flushes once, retries with backoff, and clears timers on cleanup', async () => {
  const f = fixture({ stored: [operation('queued')] }); await f.queueHooks.settle(); let attempts = 0;
  const r = mountRetry(f, async changes => { attempts++; if (attempts === 1) throw new Error('Transient failure'); return { processedIds: changes.map(x => x.id), committedLegacyPonds: {} }; });
  assert.equal(attempts, 0); r.online(); await r.h.settle();
  assert.equal(attempts, 1); assert.equal(f.timers.size, 1);
  const [id, timer] = [...f.timers][0]; assert.equal(timer.delay, 1000);
  f.timers.delete(id); timer.fn(); await r.h.settle();
  assert.equal(attempts, 2); assert.equal(f.queue.pendingChangesRef.current.length, 0); assert.equal(f.disk.has(f.key), false);
  r.h.unmount(); f.queueHooks.unmount(); assert.equal(f.timers.size, 0);
});

test('a slow cloud acknowledgement cannot clear a queue after account cleanup', async () => {
  const f = fixture({ stored: [operation('queued')] }); await f.queueHooks.settle(); const gate = deferred();
  const r = mountRetry(f, async () => { await gate.promise; return { processedIds: ['queued'], committedLegacyPonds: {} }; });
  r.online(); await r.h.settle();
  r.h.unmount(); f.queueHooks.unmount(); gate.resolve(); await r.h.settle();
  assert.equal(f.queue.pendingChangesRef.current.length, 1);
  assert.equal(JSON.parse(f.disk.get(f.key)).length, 1);
});

test('a related lifecycle batch is one durable write and replays every entity after restart', async () => {
  const f = fixture(); await f.queueHooks.settle();
  const changes = [
    { id: 'cycle', type: 'cycle', action: 'create', data: { id: 'cycle', cycleName: 'New cycle', status: 'active' } },
    { id: 'physical', type: 'physicalPond', action: 'update', data: { id: 'physical', pondName: 'A1', status: 'active', activePondId: 'new-pond' } },
    { id: 'new-pond', type: 'pond', action: 'create', data: { id: 'new-pond', pondName: 'A1', physicalPondId: 'physical', cycleId: 'cycle', samplings: [] } },
  ];
  assert.equal((await f.queue.addPendingChanges(changes)).success, true);
  assert.equal(f.writes.length, 1);
  const restored = fixture({ stored: JSON.parse(f.disk.get(f.key)) });
  await restored.queueHooks.settle();
  assert.equal(restored.state.cycles[0].id, 'cycle');
  assert.equal(restored.state.physicalPonds[0].activePondId, 'new-pond');
  assert.equal(restored.state.ponds.find(pond => pond.id === 'new-pond').cycleId, 'cycle');
  f.queueHooks.unmount(); restored.queueHooks.unmount();
});

test('a failed lifecycle batch accepts none of its related operations', async () => {
  const f = fixture({ write: async () => { throw new Error('Disk full'); } });
  await f.queueHooks.settle();
  assert.equal((await f.queue.addPendingChanges([operation('one'), operation('two')])).success, false);
  assert.equal(f.queue.pendingChangesRef.current.length, 0);
  assert.deepEqual(JSON.parse(f.disk.get(f.key)), []);
  f.queueHooks.unmount();
});

test('empty pending sync queue skips store replacement and cache rewrite', async () => {
  for (const stored of [[], null]) {
    const f = fixture({ stored });
    const { ponds, physicalPonds, cycles, harvestRecords } = f.state;
    await f.queueHooks.settle();
    assert.equal(f.queue.pendingStorageReady, true);
    assert.equal(f.queue.pendingIdentityRef.current, f.key);
    assert.equal(f.queue.pendingChanges.length, 0);
    assert.equal(f.setStateCalls, 0);
    assert.equal(f.state.ponds, ponds);
    assert.equal(f.state.physicalPonds, physicalPonds);
    assert.equal(f.state.cycles, cycles);
    assert.equal(f.state.harvestRecords, harvestRecords);
    assert.equal(f.cachePersists.length, 0);
    assert.equal(f.cacheFlushes.length, 0);
    f.queueHooks.unmount();
  }
});

test('non-empty pending sync queue still replays state and flushes farm cache', async () => {
  const f = fixture({ stored: [operation('queued-1')] });
  const initialPonds = f.state.ponds;
  await f.queueHooks.settle();
  assert.equal(f.queue.pendingStorageReady, true);
  assert.equal(f.queue.pendingChanges.length, 1);
  assert.equal(f.setStateCalls, 1);
  assert.notEqual(f.state.ponds, initialPonds);
  assert.deepEqual(plain(f.state.ponds[0].samplings), [operation('queued-1').data]);
  assert.equal(f.cachePersists.length, 1);
  assert.equal(f.cachePersists[0].userId, 'user');
  assert.equal(f.cachePersists[0].companyId, 'farm');
  assert.equal(f.cacheFlushes.length, 1);
  assert.deepEqual(f.cacheFlushes[0], { userId: 'user', companyId: 'farm' });
  f.queueHooks.unmount();
});

test('account switches skip cache rewrite for empty queues and still replay non-empty queues', async () => {
  const f = fixture({ stored: [] });
  const farm1Ponds = f.state.ponds;
  await f.queueHooks.settle();
  assert.equal(f.state.ponds, farm1Ponds);
  assert.equal(f.cachePersists.length, 0);
  assert.equal(f.cacheFlushes.length, 0);

  // Switch to second account with an empty pending queue.
  const farm2Ponds = [{ id: 'pond', samplings: [{ id: 'cached-2', date: '2026-10-12', mbw: 9, feed: 10 }] }];
  f.store.setState({ currentCompanyId: 'farm-2', farmCacheUserId: 'user-2', ponds: farm2Ponds, physicalPonds: [], cycles: [], harvestRecords: [] });
  const callsAfterSwitch2 = f.setStateCalls;
  f.runtime.activeCompanyId = 'farm-2';
  f.runtime.activeUserId = 'user-2';
  f.queueHooks.rerender();
  await f.queueHooks.settle();
  assert.equal(f.queue.pendingIdentityRef.current, getPendingSyncKey('user-2', 'farm-2'));
  assert.equal(f.queue.pendingChanges.length, 0);
  assert.equal(f.setStateCalls, callsAfterSwitch2);
  assert.equal(f.state.ponds, farm2Ponds);
  assert.equal(f.cachePersists.length, 0);
  assert.equal(f.cacheFlushes.length, 0);

  // Switch to third account with one pending change.
  const farm3Key = getPendingSyncKey('user-3', 'farm-3');
  f.disk.set(farm3Key, JSON.stringify([operation('farm3-op')]));
  const farm3Ponds = [{ id: 'pond', samplings: [] }];
  f.store.setState({ currentCompanyId: 'farm-3', farmCacheUserId: 'user-3', ponds: farm3Ponds, physicalPonds: [], cycles: [], harvestRecords: [] });
  const callsAfterSwitch3 = f.setStateCalls;
  f.runtime.activeCompanyId = 'farm-3';
  f.runtime.activeUserId = 'user-3';
  f.queueHooks.rerender();
  await f.queueHooks.settle();
  assert.equal(f.queue.pendingIdentityRef.current, farm3Key);
  assert.equal(f.queue.pendingChanges.length, 1);
  assert.equal(f.setStateCalls, callsAfterSwitch3 + 1);
  assert.notEqual(f.state.ponds, farm3Ponds);
  assert.deepEqual(plain(f.state.ponds[0].samplings), [operation('farm3-op').data]);
  assert.equal(f.cachePersists.length, 1);
  assert.equal(f.cacheFlushes.length, 1);
  assert.deepEqual(f.cacheFlushes[0], { userId: 'user-3', companyId: 'farm-3' });

  // Switch back to first account (empty queue) and verify no extra write happens.
  f.store.setState({ currentCompanyId: 'farm', farmCacheUserId: 'user', ponds: farm1Ponds, physicalPonds: [], cycles: [], harvestRecords: [] });
  const callsAfterReturn = f.setStateCalls;
  f.runtime.activeCompanyId = 'farm';
  f.runtime.activeUserId = 'user';
  f.queueHooks.rerender();
  await f.queueHooks.settle();
  assert.equal(f.queue.pendingChanges.length, 0);
  assert.equal(f.setStateCalls, callsAfterReturn);
  assert.equal(f.state.ponds, farm1Ponds);
  assert.equal(f.cachePersists.length, 1);
  assert.equal(f.cacheFlushes.length, 1);
  f.queueHooks.unmount();
});

test('offline startup, dropped connection, offline edit, reconnect flush, and clean restart behave safely', async () => {
  // Cold start offline with empty queue: no store replacement or cache rewrite.
  const f1 = fixture({ stored: null });
  const f1Ponds = f1.state.ponds;
  await f1.queueHooks.settle();
  assert.equal(f1.state.ponds, f1Ponds);
  assert.equal(f1.cachePersists.length, 0);
  assert.equal(f1.cacheFlushes.length, 0);

  // Connect, then drop connection and record an offline change.
  const committed = [];
  const r1 = mountRetry(f1, async changes => {
    committed.push(...changes.map(c => c.id));
    return { processedIds: changes.map(c => c.id), committedLegacyPonds: {} };
  });
  r1.online();
  await r1.h.settle();
  r1.offline();
  await r1.h.settle();
  const outcome = await f1.queue.addPendingChange(operation('offline-edit'));
  assert.equal(outcome.success, true);
  assert.equal(committed.length, 0);
  assert.equal(f1.cachePersists.length, 1);
  assert.equal(f1.cacheFlushes.length, 1);
  const persistedQueue = JSON.parse(f1.disk.get(f1.key));
  r1.h.unmount();
  f1.queueHooks.unmount();

  // Cold restart while still offline: non-empty queue replays and writes cache.
  const f2 = fixture({ stored: persistedQueue });
  await f2.queueHooks.settle();
  assert.deepEqual(plain(f2.state.ponds[0].samplings), [operation('offline-edit').data]);
  assert.equal(f2.cachePersists.length, 1);
  assert.equal(f2.cacheFlushes.length, 1);

  // Reconnect flushes the queued change and deletes the pending sync key.
  const r2 = mountRetry(f2, async changes => {
    committed.push(...changes.map(c => c.id));
    return { processedIds: changes.map(c => c.id), committedLegacyPonds: {} };
  });
  r2.online();
  await r2.h.settle();
  assert.deepEqual(committed, ['offline-edit']);
  assert.equal(f2.queue.pendingChangesRef.current.length, 0);
  assert.equal(f2.disk.has(f2.key), false);
  r2.h.unmount();
  f2.queueHooks.unmount();

  // Next restart with the cleared queue skips replay and cache rewrite.
  const f3 = fixture({ stored: null });
  const f3Ponds = f3.state.ponds;
  await f3.queueHooks.settle();
  assert.equal(f3.setStateCalls, 0);
  assert.equal(f3.state.ponds, f3Ponds);
  assert.equal(f3.cachePersists.length, 0);
  assert.equal(f3.cacheFlushes.length, 0);
  f3.queueHooks.unmount();
});

test('slow storage on empty queue avoids blocked cache flush while non-empty queue still flushes', async () => {
  const readGate = deferred();
  const flushGate = deferred();
  let flushResolved = false;
  const fEmpty = fixture({
    read: () => readGate.promise,
    flushCache: async () => { await flushGate.promise; flushResolved = true; },
  });
  const initialPonds = fEmpty.state.ponds;
  await fEmpty.queueHooks.settle();
  assert.equal(fEmpty.queue.pendingStorageReady, false);
  assert.equal(fEmpty.setStateCalls, 0);

  readGate.resolve(JSON.stringify([]));
  await fEmpty.queueHooks.settle();
  assert.equal(fEmpty.queue.pendingStorageReady, true);
  assert.equal(fEmpty.setStateCalls, 0);
  assert.equal(fEmpty.state.ponds, initialPonds);
  assert.equal(fEmpty.cachePersists.length, 0);
  assert.equal(fEmpty.cacheFlushes.length, 0);
  assert.equal(flushResolved, false);
  fEmpty.queueHooks.unmount();

  // Positive control: slow storage with a non-empty queue still replays and invokes cache flush.
  const readGate2 = deferred();
  const flushGate2 = deferred();
  let flush2Finished = false;
  const fNonEmpty = fixture({
    read: () => readGate2.promise,
    flushCache: async () => { await flushGate2.promise; flush2Finished = true; },
  });
  readGate2.resolve(JSON.stringify([operation('slow-op')]));
  await fNonEmpty.queueHooks.settle();
  assert.equal(fNonEmpty.queue.pendingStorageReady, true);
  assert.deepEqual(plain(fNonEmpty.state.ponds[0].samplings), [operation('slow-op').data]);
  assert.equal(fNonEmpty.cachePersists.length, 1);
  assert.equal(fNonEmpty.cacheFlushes.length, 1);
  assert.equal(flush2Finished, false);
  flushGate2.resolve();
  await fNonEmpty.queueHooks.settle();
  assert.equal(flush2Finished, true);
  fNonEmpty.queueHooks.unmount();
});

async function restoreFixture() {
  const f = fixture({ stored: [operation('queued')] });
  await f.queueHooks.settle();
  f.runtime.isOnlineRef.current = true;
  f.store.setState({ farmCacheStatus: 'ready', lastFarmCacheUpdate: Date.now() });
  const h = hooks(), listeners = [];
  const { useSyncListeners } = loadModule(folder + 'useSyncListeners.ts', {
    ...f.common, react: h.react, '@/config/firebase': { db: {} },
    'firebase/firestore': {
      collection: (_db, ...parts) => parts.at(-1),
      query: (name, ...constraints) => ({ name, constraints }),
      orderBy: () => 'order', where: () => 'delta', Timestamp: { fromMillis: ms => ms },
      onSnapshot(target, _options, next, error) {
        const listener = { ...target, next, error, active: true };
        listeners.push(listener);
        return () => { listener.active = false; };
      },
    },
  }, f.globals);
  h.mount(() => useSyncListeners(f.runtime, f.queue));
  const snapshot = (fromCache, rows = []) => ({
    metadata: { fromCache },
    forEach: fn => rows.forEach(id => fn({ id, data: () => ({ pondName: 'Fresh', samplings: [] }) })),
  });
  return { f, h, listeners, snapshot, close() { h.unmount(); f.queueHooks.unmount(); } };
}

test('manual restore needs all four full server snapshots and retains queued sampling', async () => {
  const { f, h, listeners, snapshot, close } = await restoreFixture();
  assert.ok(listeners.some(l => l.constraints.includes('delta')));
  let done = false;
  const result = h.value.manualRestore().then(() => { done = true; });
  await h.settle();
  const full = listeners.filter(l => l.active);
  assert.equal(full.length, 4);
  assert.ok(full.every(l => !l.constraints.includes('delta')));
  for (const l of full) await l.next(snapshot(true, ['stale']));
  assert.equal(f.state.ponds[0].id, 'pond');
  for (const l of full.filter(l => l.name !== 'ponds')) await l.next(snapshot(false));
  await h.settle();
  assert.equal(done, false);
  const ponds = full.find(l => l.name === 'ponds');
  const pending = snapshot(false, ['unconfirmed']);
  pending.metadata.hasPendingWrites = true;
  await ponds.next(pending);
  await h.settle();
  assert.equal(done, false);
  assert.equal(f.state.ponds[0].id, 'pond');
  await ponds.next(snapshot(false, ['pond']));
  await result;
  assert.equal(f.state.ponds[0].pondName, 'Fresh');
  assert.equal(f.state.ponds[0].samplings[0].id, 'queued');
  assert.equal(f.queue.pendingChangesRef.current.length, 1);
  close();
});

test('restore rejects offline, on listener failure, timeout and on account cleanup', async () => {
  const { f, h, listeners, close } = await restoreFixture();
  f.runtime.isOnlineRef.current = false;
  await assert.rejects(h.value.manualRestore());
  assert.equal(listeners.length, 4);
  f.runtime.isOnlineRef.current = true;
  const failed = h.value.manualRestore();
  listeners.at(-1).error(new Error('permission denied'));
  await assert.rejects(failed, /permission denied/);
  const timedOut = h.value.manualRestore();
  for (const timer of [...f.timers.values()]) timer.fn();
  await assert.rejects(timedOut, /timed out/);
  const interrupted = h.value.manualRestore();
  close();
  await assert.rejects(interrupted);
  assert.ok(listeners.every(l => !l.active));
});

test('restore also finishes when the last server response contains no changes', async () => {
  const { f, h, listeners, snapshot, close } = await restoreFixture();
  const restored = h.value.manualRestore();
  const full = listeners.filter(l => l.active);
  for (const l of full) await l.next(snapshot(false, l.name === 'ponds' ? ['pond'] : []));
  await h.settle();
  assert.equal(h.value.isRestoring, false);
  await restored;
  assert.ok(f.cacheFlushes.length > 0);
  close();
});

test('only confirmed pond results allow an empty dashboard, retry replaces failed listeners', async () => {
  const { h, listeners, snapshot, close } = await restoreFixture();
  const pond = listeners.find(l => l.name === 'ponds');
  await listeners.find(l => l.name === 'cycles').next(snapshot(false));
  await pond.next(snapshot(true));
  assert.equal((await h.settle()).pondLoad, 'loading');
  pond.error(new Error('lost access'));
  assert.equal((await h.settle()).pondLoad, 'failed');
  h.value.retryPonds();
  await h.settle();
  assert.equal(pond.active, false);
  assert.equal(h.value.pondLoad, 'loading');
  const current = listeners.find(l => l.active && l.name === 'ponds');
  await current.next(snapshot(false));
  assert.equal((await h.settle()).pondLoad, 'ready');
  close();
});
