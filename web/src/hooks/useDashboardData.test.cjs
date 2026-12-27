const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// Small hook runner: renders can be inspected before effects, as during a scope switch.
function fixture(hookName, ...args) {
  let auth = { user: { uid: 'staff', companyId: 'a' }, company: { id: 'a' } };
  let index = 0, stateUpdates = 0;
  const slots = [], effects = [], listeners = [], pendingReads = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const i = index++;
      if (!slots[i]) slots[i] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[i].value, value => { stateUpdates++; slots[i].value = typeof value === 'function' ? value(slots[i].value) : value; }];
    },
    useRef(value) { const i = index++; return slots[i] ||= { current: value }; },
    useMemo(fn, deps) { const i = index++; if (!slots[i] || !same(slots[i].deps, deps)) slots[i] = { value: fn(), deps }; return slots[i].value; },
    useCallback(fn, deps) { return react.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const i = index++;
      if (!slots[i] || !same(slots[i].deps, deps)) {
        const previous = slots[i];
        slots[i] = { deps, fn, cleanup: previous?.cleanup };
        effects.push(() => { previous?.cleanup?.(); slots[i].cleanup = fn(); });
      }
    },
  };
  const sdk = {
    collection: (_db, ...parts) => ({ path: parts.join('/') }),
    doc: (_db, ...parts) => ({ path: parts.join('/') }),
    query: (ref, ...constraints) => ({ ...ref, constraints }),
    where: (...args) => ({ where: args }), orderBy: (...args) => ({ orderBy: args }),
    limit: value => ({ limit: value }), startAfter: value => ({ startAfter: value }),
    onSnapshot(ref, ...callbacks) {
      if (typeof callbacks[0] !== 'function') callbacks.shift();
      const listener = { ref, next: callbacks[0], error: callbacks[1], stopped: false };
      listeners.push(listener);
      return () => { listener.stopped = true; };
    },
    getDocs(ref) { return new Promise((resolve, reject) => pendingReads.push({ ref, resolve, reject })); },
  };
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const mod = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    new Function('require', 'exports', 'module', code)(name => {
      if (name === 'react') return react;
      if (name === 'firebase/firestore') return sdk;
      if (name === '@/lib/firebase') return { db: {} };
      if (name === '@/contexts/AuthContext') return { useAuth: () => auth };
      if (name.endsWith('shared/operationalSummary')) return { isOperationalSummaryFresh: () => true };
      if (name.endsWith('shared/harvestCalculations')) return require('../../../shared/harvestCalculations.ts');
      if (name.startsWith('./')) return load(path.resolve(path.dirname(filename), name + '.ts'));
      throw new Error(`Unexpected dependency ${name}`);
    }, mod.exports, mod);
    cache.set(filename, mod.exports);
    return mod.exports;
  }
  const hooks = load(path.join(__dirname, 'useDashboardData.ts'));
  const render = () => { index = 0; return hooks[hookName](...args); };
  const flush = async () => { effects.splice(0).forEach(fn => fn()); await Promise.resolve(); return render(); };
  const snapshot = (ids) => ({ docs: ids.map(id => ({ id, data: () => ({ date: '2026-10-13' }) })), size: ids.length });
  return { render, flush, listeners, pendingReads, snapshot, get stateUpdates() { return stateUpdates; },
    setArgs(...next) { args.splice(0, args.length, ...next); },
    switchCompany(id, uid = 'staff') { auth = id ? { user: { uid, companyId: id }, company: { id } } : { user: null, company: { id: 'a' } }; },
    setCompanyDocument(id) { auth = { ...auth, company: id ? { id } : null }; },
    replayEffects() { slots.forEach(slot => { if (slot?.fn) { slot.cleanup?.(); slot.cleanup = slot.fn(); } }); },
    unmount() { slots.forEach(slot => slot?.cleanup?.()); },
  };
}

for (const [hook, fields] of [
  ['useCompanyPonds', ['data']], ['useCompanyMembers', ['data']],
  ['useFinanceRecords', ['expenses', 'revenues']], ['useInventoryFeeds', ['feeds', 'additives', 'ponds']],
  ['useCompanyNotifications', ['data']], ['useCompanyAssets', ['data']],
  ['useCompanyLabReports', ['data']], ['useCompanyCycles', ['data']],
]) {
  test(`${hook}: company switch hides old data before effects and ignores late snapshots/errors`, async () => {
    const f = fixture(hook);
    f.render(); await f.flush();
    const old = [...f.listeners];
    old.forEach((listener, i) => listener.next(f.snapshot([`a-${i}`])));
    let value = f.render();
    fields.forEach(field => assert.ok(value[field].length));
    f.switchCompany('b');
    value = f.render();
    fields.forEach(field => assert.equal(value[field].length, 0, `${field} leaked from company a`));
    await f.flush();
    assert.ok(old.every(listener => listener.stopped));
    const current = f.listeners.filter(listener => !listener.stopped);
    current.forEach((listener, i) => listener.next(f.snapshot([`b-${i}`])));
    old.forEach(listener => { listener.next(f.snapshot(['stale'])); listener.error(new Error('late error')); });
    value = f.render();
    fields.forEach(field => assert.ok(value[field].every(row => row.id.startsWith('b-'))));
    assert.equal(value.error, null);
    f.unmount();
    assert.ok(f.listeners.every(listener => listener.stopped));
  });
}

test('sign-out ignores a lingering company object, and same-company user changes reset data', async () => {
  const f = fixture('useCompanyPonds'); f.render(); await f.flush();
  f.listeners[0].next(f.snapshot(['private']));
  f.switchCompany('a', 'other-user');
  assert.equal(f.render().data.length, 0);
  await f.flush();
  f.listeners.at(-1).next(f.snapshot(['other-private']));
  f.switchCompany(null);
  const value = f.render();
  assert.equal(value.company, null);
  assert.equal(value.companyId, null);
  assert.equal(value.data.length, 0);
  assert.equal(value.loading, false);
  await f.flush();
  assert.ok(f.listeners.every(listener => listener.stopped));
});

test('permission errors clear previously loaded company records', async () => {
  const f = fixture('useCompanyPonds'); f.render(); await f.flush();
  f.listeners[0].next(f.snapshot(['private']));
  f.listeners[0].error(new Error('permission denied'));
  const value = f.render();
  assert.equal(value.data.length, 0);
  assert.match(value.error.message, /permission denied/);
  assert.equal(value.loading, false);
});

test('notification pagination cannot append another company’s delayed results', async () => {
  const f = fixture('useCompanyNotifications'); f.render(); await f.flush();
  f.listeners[0].next(f.snapshot(Array.from({ length: 50 }, (_, i) => `a-${i}`)));
  const loading = f.render().loadMore();
  f.switchCompany('b'); f.render(); await f.flush();
  f.listeners.at(-1).next(f.snapshot(['b-1']));
  f.pendingReads[0].resolve(f.snapshot(['a-older']));
  await loading;
  assert.deepEqual(f.render().data.map(row => row.id), ['b-1']);
  assert.equal(f.render().loadingMore, false);
});

for (const hook of ['useCompanyPonds', 'useCompanyNotifications']) {
  test(`${hook}: effect replay and repeated renders leave exactly one live listener`, async () => {
    const f = fixture(hook); f.render(); await f.flush();
    const old = f.listeners[0];
    f.replayEffects();
    const current = f.listeners.filter(item => !item.stopped).find(item => hook !== 'useCompanyPonds' || item.ref.path.endsWith('/ponds'));
    current.next(f.snapshot(['current']));
    old.next(f.snapshot(['stale']));
    old.error(new Error('stopped listener'));
    for (let i = 0; i < 3; i++) { f.render(); await f.flush(); }
    assert.deepEqual(f.render().data.map(row => row.id), ['current']);
    assert.equal(f.listeners.filter(item => !item.stopped).length, hook === 'useCompanyPonds' ? 2 : 1);
    f.unmount();
    assert.equal(f.listeners.filter(item => !item.stopped).length, 0);
  });
}

test('finance waits for both streams and keeps company-local partial results on one stream error', async () => {
  const f = fixture('useFinanceRecords'); f.render(); await f.flush();
  f.listeners[0].next(f.snapshot(['expense']));
  assert.equal(f.render().loading, true);
  f.listeners[1].error(new Error('revenue denied'));
  const value = f.render();
  assert.equal(value.loading, false);
  assert.equal(value.expenses.length, 1);
  assert.equal(value.revenues.length, 0);
  assert.match(value.error.message, /revenue denied/);
});

test('disabled cycle queries do not subscribe (mechanic asset view)', async () => {
  const f = fixture('useCompanyCycles', 'asc', false); f.render(); await f.flush();
  assert.equal(f.listeners.length, 0);
  assert.equal(f.render().loading, false);
  assert.deepEqual(f.render().data, []);
});

test('lab PDF quota state resets on company changes and ignores late document snapshots', async () => {
  const f = fixture('useCompanyLabPdfUsage'); f.render(); await f.flush();
  const old = f.listeners[0];
  old.next({ data: () => ({ water_quality: { requestCount: 4 } }) });
  assert.equal(f.render().data.water_quality.requestCount, 4);
  f.switchCompany('b');
  assert.deepEqual(f.render().data, {});
  await f.flush();
  f.listeners.at(-1).next({ data: () => ({ water_quality: { requestCount: 1 } }) });
  old.next({ data: () => ({ water_quality: { requestCount: 99 } }) });
  assert.equal(f.render().data.water_quality.requestCount, 1);
});

test('unread summary and fallback listeners stop on company switch and cannot restart afterward', async () => {
  const f = fixture('useUnreadNotificationsCount'); f.render(); await f.flush();
  const oldSummary = f.listeners[0];
  oldSummary.next({ exists: () => false, data: () => null, metadata: { fromCache: false } });
  const oldFallback = f.listeners[1]; oldFallback.next({ size: 8 });
  assert.equal(f.render(), 8);
  oldSummary.next({ exists: () => true, data: () => ({ unreadNotificationCount: 2 }) });
  oldFallback.next({ size: 99 });
  assert.equal(f.render(), 2);
  assert.equal(oldFallback.stopped, true);
  f.switchCompany('b'); assert.equal(f.render(), 0); await f.flush();
  const count = f.listeners.length;
  oldSummary.error(new Error('late error'));
  oldFallback.next({ size: 99 });
  assert.equal(f.listeners.length, count);
  assert.equal(f.render(), 0);
  f.unmount(); assert.ok(f.listeners.every(item => item.stopped));
});

test('notification pagination retains local edits, deduplicates updates and uses its own cursor', async () => {
  const f = fixture('useCompanyNotifications'); f.render(); await f.flush();
  const first = Array.from({ length: 50 }, (_, i) => `n-${i}`);
  f.listeners[0].next(f.snapshot(first));
  const more = f.render().loadMore();
  assert.equal(f.pendingReads[0].ref.constraints.find(c => c.startAfter).startAfter.id, 'n-49');
  f.pendingReads[0].resolve(f.snapshot(['n-49', 'older'])); await more;
  f.render().updateLocalItem('older', { read: true });
  f.listeners[0].next(f.snapshot(first));
  let value = f.render();
  assert.equal(value.data.filter(item => item.id === 'n-49').length, 1);
  assert.equal(value.data.find(item => item.id === 'older').read, true);
  assert.equal(value.hasMore, false);
  value.removeLocalItem('older');
  assert.equal(f.render().data.some(item => item.id === 'older'), false);
  f.render().clearLocalItems(); assert.equal(f.render().data.length, 0);
});

// Run the page handler against the real hook without rendering the dashboard.
function startMarkAll(f, unreadIds) {
  const file = path.join(__dirname, '../app/dashboard/notifications/page.tsx');
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const page = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'NotificationsPage');
  const handler = page.body.statements.filter(ts.isVariableStatement)
    .flatMap(node => node.declarationList.declarations).find(node => node.name.getText(source) === 'markAllAsRead');
  const { data, ...hook } = f.render();
  const commits = [], errors = [];
  const bindings = {
    ...hook, notifications: data, inbox: { save: async () => {} },
    db: {}, collection: () => ({}), where: (...args) => args, query: (_, ...filters) => filters,
    getDocs: async filters => {
      assert.deepEqual(filters, [['companyId', '==', hook.companyId], ['read', '==', false]]);
      return { docs: unreadIds.map(ref => ({ ref })) };
    },
    writeBatch() {
      const ids = [];
      return {
        update(ref, patch) { assert.deepEqual(patch, { read: true }); ids.push(ref); },
        commit: () => new Promise((resolve, reject) => commits.push({ ids, resolve, reject })),
      };
    },
    console: { error: (_, error) => errors.push(error) },
  };
  const code = ts.transpileModule(`(${handler.initializer.getText(source)})`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const run = new Function(...Object.keys(bindings), `return ${code}`)(...Object.values(bindings));
  return { done: run(), commits, errors };
}

for (const failedBatch of [1, 2]) {
  test(`notification bulk read leaves visible and cached rows alone if batch ${failedBatch} fails`, async () => {
    const f = fixture('useCompanyNotifications');
    f.render(); await f.flush();
    const ids = Array.from({ length: 801 }, (_, i) => `n-${i}`);
    const first = f.snapshot(ids.slice(0, 50));
    f.listeners[0].next(first);
    const more = f.render().loadMore();
    f.pendingReads.at(-1).resolve(f.snapshot(['n-50']));
    await more;
    const before = f.render().data;
    const { done, commits, errors } = startMarkAll(f, ids);
    const failure = new Error('connection dropped');
    for (let i = 0; i < failedBatch; i++) {
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(commits.length, i + 1);
      assert.deepEqual(commits[i].ids, ids.slice(i * 400, (i + 1) * 400));
      assert.equal(f.render().data, before);
      if (i + 1 === failedBatch) commits[i].reject(failure);
      else commits[i].resolve();
    }
    await done;
    assert.deepEqual(errors, [failure]);
    assert.equal(commits.length, failedBatch);
    assert.equal(f.render().data, before);
    f.listeners[0].next(first);
    assert.deepEqual(f.render().data, before);
    f.unmount();
  });
}

test('notification bulk read updates captured pages once and ignores late arrivals and stale sessions', async () => {
  const f = fixture('useCompanyNotifications');
  f.render(); await f.flush();
  const ids = Array.from({ length: 1000 }, (_, i) => `n-${i}`);
  f.listeners[0].next(f.snapshot(ids.slice(0, 50)));
  for (let i = 50; i < ids.length; i += 50) {
    const more = f.render().loadMore();
    f.pendingReads.at(-1).resolve(f.snapshot(ids.slice(i, i + 50)));
    await more;
  }
  assert.equal(f.render().data.length, ids.length);
  const { done, commits, errors } = startMarkAll(f, ids);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(commits.length, 1);

  // A live snapshot and another page arrive while the writes are pending.
  f.listeners[0].next(f.snapshot(['new', ...ids.slice(0, 49)]));
  const more = f.render().loadMore();
  f.pendingReads.at(-1).resolve(f.snapshot(['late-page']));
  await more;
  const before = f.render().data;
  const updates = f.stateUpdates;
  for (let i = 0; i < 3; i++) {
    assert.equal(commits.length, i + 1);
    assert.deepEqual(commits[i].ids, ids.slice(i * 400, (i + 1) * 400));
    assert.equal(f.stateUpdates, updates);
    commits[i].resolve();
    await new Promise(resolve => setImmediate(resolve));
  }
  await done;
  assert.deepEqual(errors, []);
  assert.equal(f.stateUpdates - updates, 1);
  const after = f.render().data;
  assert.deepEqual(after.map(item => item.id), before.map(item => item.id));
  assert.equal(after[0], before[0]);
  assert.equal(after.at(-1), before.at(-1));
  assert.ok(after.slice(1, -1).every(item => item.read === true));
  f.listeners[0].next(f.snapshot(['new']));
  assert.equal(f.render().data.filter(item => item.read).length, 950);

  const stale = startMarkAll(f, ['n-50']);
  await new Promise(resolve => setImmediate(resolve));
  f.switchCompany('b'); f.render(); await f.flush();
  f.listeners.at(-1).next(f.snapshot(['n-50']));
  const other = f.render().data;
  stale.commits[0].resolve();
  await stale.done;
  assert.deepEqual(stale.errors, []);
  assert.equal(f.render().data, other);
  f.unmount();
});

test('company queries wait for matching metadata before exposing records to role/block filters', async () => {
  const f = fixture('useCompanyPonds'); f.render(); await f.flush();
  f.listeners[0].next(f.snapshot(['a-private']));
  f.switchCompany('b'); f.setCompanyDocument('a');
  const transition = f.render();
  assert.equal(transition.companyId, null);
  assert.equal(transition.company, null);
  assert.deepEqual(transition.data, []);
  await f.flush();
  assert.ok(f.listeners.every(item => item.stopped));
  f.setCompanyDocument('b'); f.render(); await f.flush();
  assert.ok(f.listeners.some(item => !item.stopped && item.ref.path === 'companies/b/ponds'));
});

for (const [hook, count] of [['useCompanyPonds', 2], ['useCompanyBlocks', 1], ['useCompanyCycles', 1], ['useCompanyHarvestRecords', 1]]) {
  test(`${hook}: disabled views open no listeners and release active subscriptions immediately`, async () => {
    const f = fixture(hook, 'asc', false);
    assert.deepEqual(f.render().data, []); await f.flush();
    assert.equal(f.listeners.length, 0);
    f.setArgs('asc', true); f.render(); await f.flush();
    assert.equal(f.listeners.filter(item => !item.stopped).length, count);
    const old = f.listeners[0]; old.next(f.snapshot(['visible']));
    assert.equal(f.render().data.length, 1);
    f.setArgs('asc', false);
    assert.deepEqual(f.render().data, []); await f.flush();
    assert.ok(f.listeners.every(item => item.stopped));
    old.next(f.snapshot(['late']));
    assert.deepEqual(f.render().data, []);
    f.unmount();
  });
}

test('live:false mode fetches once via getDocs with zero onSnapshot listeners and isolates cache across company switch', async () => {
  const f = fixture('useCompanyPonds', 'desc', { enabled: true, includeHarvests: false, live: false });
  f.render(); await f.flush();
  assert.equal(f.listeners.length, 0);
  assert.equal(f.pendingReads.length, 1);
  f.pendingReads[0].resolve(f.snapshot(['p-1', 'p-2']));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.render().data.map(row => row.id), ['p-1', 'p-2']);

  // Switching company clears cached results and issues a new scoped getDocs.
  f.switchCompany('b');
  assert.deepEqual(f.render().data, []);
  await f.flush();
  assert.equal(f.listeners.length, 0);
  assert.equal(f.pendingReads.length, 2);
  f.pendingReads[1].resolve(f.snapshot(['b-1']));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.render().data.map(row => row.id), ['b-1']);
  f.unmount();
});

test('useCompanyPonds scans harvest records in bounded O(H * L) rather than O(P * H * L)', async () => {
  const f = fixture('useCompanyPonds', 'desc', { enabled: true, includeHarvests: true, live: true });
  f.render(); await f.flush();
  const pondListener = f.listeners.find(item => item.ref.path.endsWith('/ponds'));
  const harvestListener = f.listeners.find(item => item.ref.path.endsWith('/harvestRecords'));
  assert.ok(pondListener && harvestListener);

  const pondCount = 60;
  const harvestCount = 120;
  const pondDocs = Array.from({ length: pondCount }, (_, i) => ({
    id: `pond-${i}`,
    data: () => ({ pondName: `P-${i + 1}`, cycleId: 'cycle-2', pondCycleId: `pc-${i}` }),
  }));

  let lineReads = 0;
  const harvestDocs = Array.from({ length: harvestCount }, (_, h) => {
    const rawLines = [
      { pondId: `pond-${h % pondCount}`, pondCycleId: `pc-${h % pondCount}`, cycleId: 'cycle-2', harvestType: h >= harvestCount - pondCount ? 'final' : 'partial' },
      { pondId: `old-pond-${h % pondCount}`, pondCycleId: `old-pc-${h % pondCount}`, cycleId: 'cycle-1', harvestType: 'final' },
    ];
    const trackedLines = new Proxy(rawLines, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && /^\d+$/.test(prop)) lineReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    return {
      id: `h-${h}`,
      data: () => ({
        date: `2026-08-${String((h % 28) + 1).padStart(2, '0')}`,
        cycleId: 'cycle-2',
        voided: false,
        ponds: trackedLines,
      }),
    };
  });

  pondListener.next({ docs: pondDocs, size: pondDocs.length });
  harvestListener.next({ docs: harvestDocs, size: harvestDocs.length });
  const result = f.render();
  assert.equal(result.data.length, pondCount);
  assert.equal(result.data[0].finalHarvestDates.length, 1);
  // Bounded to O(H * L): a single pass reads at most 2 * harvestCount lines (240), not pondCount * 2 * harvestCount (14,400).
  assert.ok(
    lineReads <= harvestCount * 2,
    `expected O(H * L) harvest line reads <= ${harvestCount * 2}, got ${lineReads}`,
  );
  f.unmount();
});

test('useCompanyPonds with includeHarvests:false opens no harvestRecords listener and does not wait on slow/dropped harvests', async () => {
  const f = fixture('useCompanyPonds', 'desc', { includeHarvests: false });
  f.render(); await f.flush();
  assert.equal(f.listeners.length, 1);
  assert.equal(f.listeners[0].ref.path, 'companies/a/ponds');
  assert.equal(f.listeners.some(item => item.ref.path.endsWith('/harvestRecords')), false);

  f.listeners[0].next(f.snapshot(['pond-1', 'pond-2']));
  const result = f.render();
  assert.equal(result.loading, false);
  assert.equal(result.harvestsLoading, false);
  assert.equal(result.harvestsError, null);
  assert.deepEqual(result.harvestRecords, []);
  assert.deepEqual(result.data.map(row => row.id), ['pond-1', 'pond-2']);
  f.unmount();
});
