const assert = require('node:assert/strict');
const test = require('node:test');
const { performance } = require('node:perf_hooks');
const { loadModule } = require('../../../scripts/test-module.cjs');

const flush = async (turns = 4) => {
  for (let i = 0; i < turns; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

function mountChecker() {
  let cleanup, notifySummary, rejectRefresh;
  const listeners = [];
  const refresh = new Promise((_, reject) => { rejectRefresh = reject; });
  const firestore = {
    doc: () => 'summary',
    collection: (_, ...path) => path.at(-1),
    query: source => source,
    where: () => ({}),
    onSnapshot(source, ...args) {
      if (source === 'summary') notifySummary = args[1];
      listeners.push(source);
      return () => listeners.splice(listeners.indexOf(source), 1);
    },
  };
  const { useNotificationChecker } = loadModule('web/src/hooks/useNotificationChecker.ts', {
    react: { useEffect(effect) { cleanup = effect(); } },
    'firebase/firestore': firestore,
    'firebase/functions': { getFunctions: () => ({}), httpsCallable: () => () => refresh },
    '@/lib/firebase': {},
    '@/lib/notificationService': {},
    '../../../shared/operationalSummary': { isOperationalSummaryFresh: data => data.fresh },
  }, { setInterval, clearInterval });
  useNotificationChecker('farm', 'owner');
  function snapshot(fresh) {
    notifySummary({ exists: () => fresh, data: () => ({ fresh }), metadata: { fromCache: false } });
  }
  snapshot(false);
  return { cleanup, snapshot, listeners, fail: async () => { rejectRefresh(new Error('offline')); await Promise.resolve(); } };
}

function createFallbackHarness({
  companyId = 'farm',
  role = 'owner',
  refreshBehavior = 'reject',
  autoResolveReads = true,
  failTypes = new Set(),
  failAddDoc = false,
  withWindow = true,
  perDocDataSpinMs = 0,
} = {}) {
  const baseNow = Date.now();
  let clock = 0;
  let timerId = 0;
  let cleanup = () => {};
  const timers = new Map();
  const callbacks = new Map();
  const onlineListeners = new Set();
  const pendingReads = [];
  const readHistory = [];
  const writes = [];
  const errors = [];
  const unreadDocsByType = new Map([
    ['feed_low_stock', []],
    ['asset_overdue', []],
  ]);
  const stats = {
    refreshCalls: 0,
    subscriptions: 0,
    getDocsCalls: 0,
    getDocsByType: { feed_low_stock: 0, asset_overdue: 0 },
    maxPendingReads: 0,
    returnedDocs: 0,
    inspectedDocs: 0,
    writeAttempts: 0,
    errors: 0,
  };

  class FakeDate extends Date {
    constructor(...args) {
      if (args.length === 0) super(baseNow + clock);
      else super(...args);
    }
    static now() {
      return baseNow + clock;
    }
  }

  const fakeSetTimeout = (fn, ms = 0) => {
    const id = ++timerId;
    timers.set(id, { at: clock + ms, fn, repeat: null });
    return id;
  };
  const fakeClearTimeout = (id) => {
    timers.delete(id);
  };
  const fakeSetInterval = (fn, ms = 0) => {
    const id = ++timerId;
    timers.set(id, { at: clock + ms, fn, repeat: ms });
    return id;
  };
  const fakeClearInterval = (id) => {
    timers.delete(id);
  };

  const tick = async (ms) => {
    const target = clock + ms;
    for (;;) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > target) break;
      const [id, entry] = next;
      clock = entry.at;
      if (entry.repeat !== null) {
        timers.set(id, { ...entry, at: clock + entry.repeat });
      } else {
        timers.delete(id);
      }
      entry.fn();
      await flush();
    }
    clock = target;
    await flush();
  };

  const fakeWindow = withWindow ? {
    addEventListener(event, handler) {
      if (event === 'online') onlineListeners.add(handler);
    },
    removeEventListener(event, handler) {
      if (event === 'online') onlineListeners.delete(handler);
    },
    dispatchOnline() {
      for (const handler of [...onlineListeners]) handler();
    },
  } : undefined;

  const globals = {
    Date: FakeDate,
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    setInterval: fakeSetInterval,
    clearInterval: fakeClearInterval,
    console: {
      error: (...args) => {
        stats.errors += 1;
        errors.push(args);
      },
    },
    ...(fakeWindow ? { window: fakeWindow } : {}),
  };

  const makeStoredNotificationDoc = (record) => ({
    id: record.id,
    data() {
      stats.inspectedDocs += 1;
      if (perDocDataSpinMs > 0) {
        const until = performance.now() + perDocDataSpinMs;
        while (performance.now() < until) {
          // Simulate constrained CPU cost per inspected document.
        }
      }
      return record.payload;
    },
  });

  const firestore = {
    doc: (_, ...parts) => parts.join('/'),
    collection: (_, ...parts) => parts.join('/'),
    where: (field, op, value) => ({ field, op, value }),
    query: (path, ...filters) => ({ path, filters }),
    Timestamp: {
      now: () => ({ toDate: () => new FakeDate(baseNow + clock) }),
    },
    onSnapshot(target, ...args) {
      const path = typeof target === 'string' ? target : target.path;
      const onNext = typeof args[0] === 'function' ? args[0] : args[1];
      stats.subscriptions += 1;
      callbacks.set(path, onNext);
      return () => {
        callbacks.delete(path);
      };
    },
    getDocs(q) {
      assert.equal(q.path, 'notifications');
      const filterMap = Object.fromEntries(q.filters.map((f) => [f.field, f.value]));
      assert.equal(filterMap.read, false);
      stats.getDocsCalls += 1;
      stats.getDocsByType[filterMap.type] = (stats.getDocsByType[filterMap.type] || 0) + 1;
      readHistory.push({ at: clock, companyId: filterMap.companyId, type: filterMap.type });

      let finish;
      const promise = new Promise((resolve, reject) => {
        finish = () => {
          if (failTypes.has(filterMap.type)) {
            reject(new Error(`unavailable:${filterMap.type}`));
            return;
          }
          const records = (unreadDocsByType.get(filterMap.type) || []).filter(
            (record) => record.payload.companyId === filterMap.companyId,
          );
          const docs = records.map(makeStoredNotificationDoc);
          stats.returnedDocs += docs.length;
          resolve({ docs });
        };
      });

      const entry = {
        type: filterMap.type,
        companyId: filterMap.companyId,
        resolveNow: () => {
          const index = pendingReads.indexOf(entry);
          if (index >= 0) pendingReads.splice(index, 1);
          finish();
        },
      };
      pendingReads.push(entry);
      stats.maxPendingReads = Math.max(stats.maxPendingReads, pendingReads.length);

      if (autoResolveReads) {
        queueMicrotask(() => entry.resolveNow());
      }
      return promise;
    },
    async addDoc(path, payload) {
      assert.equal(path, 'notifications');
      stats.writeAttempts += 1;
      if (failAddDoc) throw new Error('write-unavailable');
      writes.push({ at: clock, ...payload });
      const list = unreadDocsByType.get(payload.type) || [];
      list.push({ id: `written-${writes.length}`, payload });
      unreadDocsByType.set(payload.type, list);
      return { id: `written-${writes.length}` };
    },
  };

  const { NotificationService } = loadModule(
    'web/src/lib/notificationService.ts',
    { './firebase': {}, 'firebase/firestore': firestore },
    globals,
  );

  const { useNotificationChecker } = loadModule(
    'web/src/hooks/useNotificationChecker.ts',
    {
      react: {
        useEffect(effect) {
          cleanup = effect() || (() => {});
        },
      },
      'firebase/firestore': firestore,
      'firebase/functions': {
        getFunctions: () => ({}),
        httpsCallable: (_, name) => () => {
          assert.equal(name, 'ensureOperationalSummary');
          stats.refreshCalls += 1;
          if (refreshBehavior === 'hang') return new Promise(() => {});
          if (refreshBehavior === 'resolve') return Promise.resolve({ data: { refreshed: true } });
          return Promise.reject(new Error('offline'));
        },
      },
      '@/lib/firebase': {},
      '@/lib/notificationService': { NotificationService },
    },
    globals,
  );

  const mount = (nextCompanyId = companyId, nextRole = role) => {
    companyId = nextCompanyId;
    useNotificationChecker(nextCompanyId, nextRole);
  };

  const emitSummary = (fresh, { fromCache = false } = {}) => {
    const cb = callbacks.get(`companies/${companyId}/summaries/dashboard`);
    assert(cb, 'summary listener should be registered');
    cb({
      exists: () => fresh,
      metadata: { fromCache },
      data: () => ({
        operationalSummaryVersion: 1,
        operationalFullRefreshAt: new FakeDate(baseNow + clock),
      }),
    });
  };

  const emitSource = (sourceName, rows) => {
    const path = sourceName === 'assets' ? 'assets' : `companies/${companyId}/${sourceName}`;
    const cb = callbacks.get(path);
    assert(cb, `${sourceName} listener should be registered`);
    cb({
      docs: rows.map((row) => ({
        id: row.id,
        data: () => row,
      })),
    });
  };

  const seedUnread = (type, records) => {
    unreadDocsByType.set(
      type,
      records.map((rec, index) => ({
        id: rec.id || `${type}-${index}`,
        payload: {
          companyId: rec.companyId || companyId,
          type,
          read: false,
          data: type === 'feed_low_stock' ? { itemId: rec.entityId } : { assetId: rec.entityId },
          timestamp: rec.timestamp === null
            ? null
            : { toDate: () => new FakeDate(baseNow + clock - (rec.ageMs ?? 1_000)) },
        },
      })),
    );
  };

  const resolvePendingReads = async (type) => {
    const matching = type
      ? pendingReads.filter((entry) => entry.type === type)
      : [...pendingReads];
    for (const entry of matching) entry.resolveNow();
    await flush();
  };

  return {
    NotificationService,
    stats,
    writes,
    errors,
    timers,
    callbacks,
    onlineListeners,
    pendingReads,
    readHistory,
    failTypes,
    now: () => baseNow + clock,
    mount,
    unmount: () => cleanup(),
    emitSummary,
    emitSource,
    seedUnread,
    tick,
    flush,
    resolvePendingReads,
    dispatchOnline: async () => {
      assert(fakeWindow, 'window mock not enabled');
      fakeWindow.dispatchOnline();
      await flush();
    },
  };
}

test('late refresh failure leaves no listeners after the dashboard closes', async () => {
  const checker = mountChecker();
  checker.cleanup();
  await checker.fail();
  assert.deepEqual(checker.listeners, []);
});

test('a fresh summary wins when an older refresh fails', async t => {
  const checker = mountChecker();
  t.after(checker.cleanup);
  checker.snapshot(true);
  await checker.fail();
  assert.deepEqual(checker.listeners, ['summary']);
});

test('a failed refresh still starts the fallback while the summary is missing', async t => {
  const checker = mountChecker();
  t.after(checker.cleanup);
  await checker.fail();
  assert.deepEqual(checker.listeners, ['summary', 'feeds', 'additives', 'assets']);
  checker.snapshot(true);
  assert.deepEqual(checker.listeners, ['summary']);
});

test('fresh summary uses zero fallback listeners and zero notification queries', async t => {
  const h = createFallbackHarness();
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(true);
  await h.flush();
  await h.tick(20_000);
  assert.equal(h.callbacks.size, 1);
  assert.equal(h.stats.refreshCalls, 0);
  assert.equal(h.stats.getDocsCalls, 0);
  assert.equal(h.writes.length, 0);
});

test('parity with existing alert rules, 24h dedup window, and direct NotificationService signatures', async t => {
  const h = createFallbackHarness();
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.seedUnread('feed_low_stock', [
    { entityId: 'feed-recent', ageMs: 60_000 },
    { entityId: 'feed-expired', ageMs: 25 * 60 * 60 * 1000 },
    { entityId: 'feed-no-ts', timestamp: null },
  ]);
  h.seedUnread('asset_overdue', [
    { entityId: 'asset-recent', ageMs: 30_000 },
    { entityId: 'asset-expired', ageMs: 26 * 60 * 60 * 1000 },
  ]);

  h.emitSource('feeds', [
    { id: 'feed-zero', feedName: 'Starter', totalStock: 0, reorderLevel: 10, unit: 'kg' },
    { id: 'feed-mid', feedName: 'Grower', totalStock: 8, reorderLevel: 10, unit: 'kg' },
    { id: 'feed-ok', feedName: 'Finisher', totalStock: 25, reorderLevel: 10, unit: 'kg' },
    { id: 'feed-recent', feedName: 'Recent Feed', totalStock: 1, reorderLevel: 10, unit: 'kg' },
    { id: 'feed-expired', feedName: 'Expired Feed', totalStock: 2, reorderLevel: 10, unit: 'kg' },
    { id: 'feed-no-ts', feedName: 'No Timestamp Feed', totalStock: 2, reorderLevel: 10, unit: 'kg' },
  ]);
  h.emitSource('additives', [
    { id: 'add-low', additiveName: 'Probiotic', totalStock: 1, reorderLevel: 5, unit: 'L' },
    { id: 'add-mix', additiveName: 'Mix', inventoryKind: 'treatmentMix', totalStock: 0, reorderLevel: 5, unit: 'L' },
  ]);
  h.emitSource('assets', [
    {
      id: 'asset-overdue-new',
      assetName: 'DO Meter',
      currentHolder: 'Ana',
      transferHistory: [{ toUserName: 'Ana', expectedReturn: new Date(h.now() - 86_400_000) }],
    },
    {
      id: 'asset-returned',
      assetName: 'Scale',
      currentHolder: 'Ana',
      transferHistory: [{ toUserName: 'Ana', expectedReturn: new Date(h.now() - 86_400_000), returned: true }],
    },
    {
      id: 'asset-recent',
      assetName: 'Pump',
      currentHolder: 'Ben',
      transferHistory: [{ toUserName: 'Ben', expectedReturn: new Date(h.now() - 86_400_000) }],
    },
    {
      id: 'asset-expired',
      assetName: 'Net',
      currentHolder: 'Ben',
      transferHistory: [{ toUserName: 'Ben', expectedReturn: new Date(h.now() - 86_400_000) }],
    },
  ]);

  await h.tick(500);

  // Bounded to 2 queries (1 per operational type) regardless of candidate count.
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.stats.getDocsByType.feed_low_stock, 1);
  assert.equal(h.stats.getDocsByType.asset_overdue, 1);

  const writtenLowStock = h.writes.filter((w) => w.type === 'feed_low_stock');
  const writtenOverdue = h.writes.filter((w) => w.type === 'asset_overdue');
  assert.deepEqual(
    writtenLowStock.map((w) => w.data.itemId).sort(),
    ['add-low', 'feed-expired', 'feed-mid', 'feed-no-ts', 'feed-zero'],
  );
  assert.equal(writtenLowStock.find((w) => w.data.itemId === 'feed-zero').priority, 'high');
  assert.equal(writtenLowStock.find((w) => w.data.itemId === 'feed-mid').priority, 'medium');
  assert.deepEqual(
    writtenOverdue.map((w) => w.data.assetId).sort(),
    ['asset-expired', 'asset-overdue-new'],
  );

  // Direct single-caller API still works with original positional signatures.
  const callsBeforeDirect = h.stats.getDocsCalls;
  await h.NotificationService.createLowStockNotification('farm', 'Direct Feed', 'feed', 1, 5, 'kg', 'direct-1');
  await h.NotificationService.createLowStockNotification('farm', 'Direct Feed', 'feed', 1, 5, 'kg', 'direct-1');
  await h.NotificationService.createOverdueAssetNotification(
    'farm',
    'direct-asset-1',
    'Direct Asset',
    'Lee',
    new Date(h.now() - 10_000),
  );
  assert.equal(h.stats.getDocsCalls, callsBeforeDirect + 3);
  assert.equal(h.writes.filter((w) => w.data.itemId === 'direct-1').length, 1);
  assert.equal(h.writes.filter((w) => w.data.assetId === 'direct-asset-1').length, 1);
});

test('bounded Firestore query count for typical, single-type, and empty candidate passes', async t => {
  const h = createFallbackHarness();
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  // Empty candidates -> 0 queries.
  h.emitSource('feeds', [{ id: 'f1', feedName: 'OK', totalStock: 100, reorderLevel: 10 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 0);

  // Only low stock candidates -> 1 query (feed_low_stock only).
  h.emitSource('feeds', Array.from({ length: 12 }, (_, i) => ({
    id: `f-${i}`,
    feedName: `Feed ${i}`,
    totalStock: 1,
    reorderLevel: 10,
  })));
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.stats.getDocsByType.feed_low_stock, 1);
  assert.equal(h.stats.getDocsByType.asset_overdue, 0);

  // Updating assets only triggers asset_overdue (1 query, does not re-query feed_low_stock).
  h.emitSource('assets', Array.from({ length: 8 }, (_, i) => ({
    id: `a-${i}`,
    assetName: `Asset ${i}`,
    currentHolder: 'Ops',
    transferHistory: [{ toUserName: 'Ops', expectedReturn: new Date(h.now() - 86_400_000) }],
  })));
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.stats.getDocsByType.feed_low_stock, 1);
  assert.equal(h.stats.getDocsByType.asset_overdue, 1);
});

test('slow lookup for one alert type does not block the other alert type', async t => {
  const h = createFallbackHarness({ autoResolveReads: false });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [{ id: 'slow-feed', feedName: 'Feed', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', [{
    id: 'fast-asset',
    assetName: 'Aerator',
    currentHolder: 'Kai',
    transferHistory: [{ toUserName: 'Kai', expectedReturn: new Date(h.now() - 86_400_000) }],
  }]);

  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.pendingReads.length, 2);
  assert.equal(h.writes.length, 0);

  // Resolve asset_overdue first while feed_low_stock stays slow/pending.
  await h.resolvePendingReads('asset_overdue');
  assert.equal(h.pendingReads.length, 1);
  assert.equal(h.pendingReads[0].type, 'feed_low_stock');
  assert.deepEqual(h.writes.map((w) => w.data.assetId), ['fast-asset']);

  // Later feed_low_stock finishes and writes its alert too.
  await h.tick(2_500);
  await h.resolvePendingReads('feed_low_stock');
  assert.equal(h.pendingReads.length, 0);
  assert.deepEqual(
    h.writes.map((w) => w.data.itemId || w.data.assetId).sort(),
    ['fast-asset', 'slow-feed'],
  );
});

test('cleanup and unmount cancel in-flight writes, timers, and listeners with no cross-company leakage', async t => {
  const h = createFallbackHarness({ autoResolveReads: false });
  h.mount('farm-a', 'owner');
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [{ id: 'shared-item-id', feedName: 'Feed A', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.pendingReads.length, 1);
  assert.equal(h.onlineListeners.size, 1);

  // Unmount while the read is still in flight.
  h.unmount();
  assert.equal(h.callbacks.size, 0);
  assert.equal(h.timers.size, 0);
  assert.equal(h.onlineListeners.size, 0);

  // Resolving the orphaned read must not write any notifications.
  await h.resolvePendingReads();
  assert.equal(h.writes.length, 0);

  // Mount a different company with the same item ID; nothing was cached across companies.
  h.mount('farm-b', 'owner');
  h.emitSummary(false);
  await h.flush();
  h.emitSource('feeds', [{ id: 'shared-item-id', feedName: 'Feed B', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  await h.resolvePendingReads();
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0].companyId, 'farm-b');
  assert.equal(h.writes[0].data.itemId, 'shared-item-id');
  h.unmount();
  assert.equal(h.callbacks.size, 0);
  assert.equal(h.timers.size, 0);
  assert.equal(h.onlineListeners.size, 0);
});

test('overlapping check passes stay single-flight per type and avoid duplicate writes', async t => {
  const h = createFallbackHarness({ autoResolveReads: false });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  // Pass 1 starts for feed-1 and stays in flight on a slow network.
  h.emitSource('feeds', [{ id: 'feed-1', feedName: 'Feed 1', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.pendingReads.length, 1);

  // Two more snapshots arrive and debounce fires while pass 1 is still in flight.
  h.emitSource('feeds', [
    { id: 'feed-1', feedName: 'Feed 1', totalStock: 1, reorderLevel: 5 },
    { id: 'feed-2', feedName: 'Feed 2', totalStock: 1, reorderLevel: 5 },
  ]);
  await h.tick(500);
  h.emitSource('feeds', [
    { id: 'feed-1', feedName: 'Feed 1', totalStock: 1, reorderLevel: 5 },
    { id: 'feed-2', feedName: 'Feed 2', totalStock: 1, reorderLevel: 5 },
    { id: 'feed-3', feedName: 'Feed 3', totalStock: 1, reorderLevel: 5 },
  ]);
  await h.tick(500);

  // Still only 1 in-flight query (no overlapping fan-out).
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.stats.maxPendingReads, 1);

  // Pass 1 resolves -> writes feed-1 -> coalesced follow-up pass 2 starts.
  await h.resolvePendingReads('feed_low_stock');
  assert.deepEqual(h.writes.map((w) => w.data.itemId), ['feed-1']);
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.pendingReads.length, 1);

  // Pass 2 resolves -> sees feed-1 already unread -> writes only feed-2 and feed-3.
  await h.resolvePendingReads('feed_low_stock');
  assert.deepEqual(
    h.writes.map((w) => w.data.itemId).sort(),
    ['feed-1', 'feed-2', 'feed-3'],
  );
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.pendingReads.length, 0);
});

test('dropped read avoids blind writes, does not block healthy type, and recovers on backoff retry', async t => {
  const h = createFallbackHarness({ failTypes: new Set(['feed_low_stock']) });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [
    { id: 'feed-a', feedName: 'Feed A', totalStock: 1, reorderLevel: 5 },
    { id: 'feed-b', feedName: 'Feed B', totalStock: 1, reorderLevel: 5 },
  ]);
  h.emitSource('additives', []);
  h.emitSource('assets', [{
    id: 'asset-a',
    assetName: 'Pump A',
    currentHolder: 'Sam',
    transferHistory: [{ toUserName: 'Sam', expectedReturn: new Date(h.now() - 86_400_000) }],
  }]);

  await h.tick(500);
  // Healthy asset_overdue succeeded; failing feed_low_stock made 0 blind writes.
  assert.equal(h.stats.getDocsCalls, 2);
  assert.deepEqual(h.writes.map((w) => w.data.assetId), ['asset-a']);
  assert.equal(h.writes.filter((w) => w.type === 'feed_low_stock').length, 0);

  // Network recovers before backoff retry fires (5,000 ms).
  h.failTypes.delete('feed_low_stock');
  await h.tick(4_999);
  assert.equal(h.stats.getDocsByType.feed_low_stock, 1);
  await h.tick(1);

  // Only feed_low_stock retried and created its missing alerts.
  assert.equal(h.stats.getDocsByType.feed_low_stock, 2);
  assert.equal(h.stats.getDocsByType.asset_overdue, 1);
  assert.deepEqual(
    h.writes.filter((w) => w.type === 'feed_low_stock').map((w) => w.data.itemId).sort(),
    ['feed-a', 'feed-b'],
  );
});

test('offline failure bounds automatic retries and recovers immediately on browser online reconnect', async t => {
  const h = createFallbackHarness({ failTypes: new Set(['feed_low_stock']) });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [{ id: 'offline-feed', feedName: 'Feed', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.writes.length, 0);

  // Stay offline past all 5 bounded backoff retries (5s + 10s + 20s + 40s + 80s = 155s).
  await h.tick(300_000);
  assert.equal(h.stats.getDocsCalls, 6);
  assert.equal(h.writes.length, 0);

  // Further time offline does not keep hammering Firestore.
  await h.tick(300_000);
  assert.equal(h.stats.getDocsCalls, 6);

  // Browser reconnects -> immediate recovery creates the alert without waiting 6 hours.
  h.failTypes.delete('feed_low_stock');
  await h.dispatchOnline();
  assert.equal(h.stats.getDocsCalls, 7);
  assert.deepEqual(h.writes.map((w) => w.data.itemId), ['offline-feed']);
});

test('large account (15,000 rows, 3,000 candidates) stays bounded to 2 queries and linear inspections', async t => {
  const h = createFallbackHarness({ refreshBehavior: 'hang', autoResolveReads: false });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  // Wait 15s fallback delay when summary refresh hangs.
  await h.tick(14_999);
  assert.equal(h.callbacks.size, 1);
  await h.tick(1);
  assert.equal(h.callbacks.size, 4);

  const perCollection = 5_000;
  const lowIds = [];
  const overdueIds = [];
  const makeInventory = (prefix) => Array.from({ length: perCollection }, (_, i) => {
    const id = `${prefix}-${i}`;
    const isLow = i % 5 === 0;
    if (isLow) lowIds.push(id);
    return { id, feedName: id, additiveName: id, totalStock: isLow ? 1 : 10, reorderLevel: 2, unit: 'kg' };
  });
  const assets = Array.from({ length: perCollection }, (_, i) => {
    const id = `asset-${i}`;
    const isOverdue = i % 5 === 0;
    if (isOverdue) overdueIds.push(id);
    return {
      id,
      assetName: id,
      currentHolder: isOverdue ? 'Operator' : null,
      transferHistory: [{ toUserName: 'Operator', expectedReturn: new Date(h.now() - 86_400_000) }],
    };
  });

  const feeds = makeInventory('feed');
  const additives = makeInventory('additive');

  h.seedUnread('feed_low_stock', lowIds.map((entityId, i) => ({
    entityId,
    ageMs: i % 5 === 0 ? 48 * 60 * 60 * 1000 : 1_000,
  })));
  h.seedUnread('asset_overdue', overdueIds.map((entityId, i) => ({
    entityId,
    ageMs: i % 5 === 0 ? 48 * 60 * 60 * 1000 : 1_000,
  })));

  h.emitSource('feeds', feeds);
  h.emitSource('additives', additives);
  h.emitSource('assets', assets);

  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.stats.maxPendingReads, 2);
  assert.equal(h.writes.length, 0);

  await h.resolvePendingReads();
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.stats.returnedDocs, 3_000);
  assert.equal(h.stats.inspectedDocs, 3_000);
  assert.equal(h.writes.length, 600);
});

test('constrained CPU stress stays linear in unread document inspections instead of quadratic', async t => {
  // With 0.05 ms simulated CPU cost per doc.data() call:
  // Linear (300 inspections) takes ~15 ms; quadratic N*M (300 * 150 = 45,000 inspections) would take ~2,250 ms.
  const h = createFallbackHarness({ perDocDataSpinMs: 0.05 });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  const feeds = Array.from({ length: 150 }, (_, i) => ({
    id: `cpu-feed-${i}`,
    feedName: `Feed ${i}`,
    totalStock: 1,
    reorderLevel: 5,
    unit: 'kg',
  }));
  const assets = Array.from({ length: 150 }, (_, i) => ({
    id: `cpu-asset-${i}`,
    assetName: `Asset ${i}`,
    currentHolder: 'Ops',
    transferHistory: [{ toUserName: 'Ops', expectedReturn: new Date(h.now() - 86_400_000) }],
  }));

  h.seedUnread('feed_low_stock', feeds.map((f) => ({ entityId: f.id, ageMs: 1_000 })));
  h.seedUnread('asset_overdue', assets.map((a) => ({ entityId: a.id, ageMs: 1_000 })));

  h.emitSource('feeds', feeds);
  h.emitSource('additives', []);
  h.emitSource('assets', assets);

  const started = performance.now();
  await h.tick(500);
  const elapsedMs = performance.now() - started;

  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.stats.inspectedDocs, 300);
  assert.equal(h.writes.length, 0);
  assert.ok(elapsedMs < 500, `Expected constrained CPU pass under 500ms, got ${elapsedMs.toFixed(1)}ms`);
});

test('duplicate entity IDs within one pass write only once and direct callers keep read-error fallback', async t => {
  const h = createFallbackHarness();
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  // Feed and additive sharing the same ID should produce one notification, not two.
  h.emitSource('feeds', [{ id: 'dup-1', feedName: 'Feed Dup', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', [{ id: 'dup-1', additiveName: 'Add Dup', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.writes.filter((w) => w.data.itemId === 'dup-1').length, 1);

  // Direct single-item caller without recentUnreadIds preserves original error-tolerant behavior.
  h.failTypes.add('feed_low_stock');
  await h.NotificationService.createLowStockNotification('farm', 'Solo Feed', 'feed', 0, 5, 'kg', 'solo-1');
  assert.equal(h.writes.filter((w) => w.data.itemId === 'solo-1').length, 1);
  assert.ok(h.stats.errors >= 1);
});

test('summary becoming fresh mid-flight cancels pending writes and pending retry timers', async t => {
  const h = createFallbackHarness({ autoResolveReads: false });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [{ id: 'mid-feed', feedName: 'Mid Feed', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);
  assert.equal(h.pendingReads.length, 1);

  // Dashboard summary becomes fresh while fallback read is still in flight.
  h.emitSummary(true);
  assert.equal(h.callbacks.size, 1);
  assert.equal(h.timers.size, 0);
  assert.equal(h.onlineListeners.size, 0);

  await h.resolvePendingReads();
  assert.equal(h.writes.length, 0);
});

test('online reconnect firing while a failing read is in flight triggers an immediate recovery pass', async t => {
  const h = createFallbackHarness({ autoResolveReads: false, failTypes: new Set(['feed_low_stock']) });
  t.after(() => h.unmount());
  h.mount();
  h.emitSummary(false);
  await h.flush();

  h.emitSource('feeds', [{ id: 'race-feed', feedName: 'Race Feed', totalStock: 1, reorderLevel: 5 }]);
  h.emitSource('additives', []);
  h.emitSource('assets', []);
  await h.tick(500);

  // Fail pass 1 so needsRetry becomes true and retry timer is scheduled for 5s.
  await h.resolvePendingReads('feed_low_stock');
  assert.equal(h.stats.getDocsCalls, 1);
  assert.equal(h.writes.length, 0);

  // Advance 5s so retry #1 starts while still failing, and stays in flight.
  await h.tick(5_000);
  assert.equal(h.stats.getDocsCalls, 2);
  assert.equal(h.pendingReads.length, 1);

  // Browser reconnects while retry #1 is still in flight; then retry #1 rejects as stale offline attempt.
  h.failTypes.delete('feed_low_stock');
  await h.dispatchOnline();
  // Still single-flight until attempt 2 settles; force attempt 2 to fail by temporarily marking failTypes?
  // Even if attempt 2 fails, onlineWhileInFlight triggers attempt 3 immediately.
  h.failTypes.add('feed_low_stock');
  await h.resolvePendingReads('feed_low_stock');
  assert.equal(h.stats.getDocsCalls, 3);
  assert.equal(h.pendingReads.length, 1);

  // Attempt 3 succeeds on the live network and writes the alert immediately.
  h.failTypes.delete('feed_low_stock');
  await h.resolvePendingReads('feed_low_stock');
  assert.deepEqual(h.writes.map((w) => w.data.itemId), ['race-feed']);
});
