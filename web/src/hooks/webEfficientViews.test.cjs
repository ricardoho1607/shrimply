const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const overviewRequestPath = path.join(__dirname, '../lib/webPondOverviewRequest.ts');
const regionalCallablePath = path.join(__dirname, '../lib/regionalCallable.ts');
function overviewRequestModule(firebase, navigator) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(overviewRequestPath, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', 'module', 'navigator', code)(name => {
    assert.equal(name, 'firebase/functions'); return firebase;
  }, mod.exports, mod, navigator);
  return mod.exports;
}
function regionalCallableModule(firebase, navigator) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(regionalCallablePath, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', 'module', 'navigator', code)(name => {
    assert.equal(name, 'firebase/functions'); return firebase;
  }, mod.exports, mod, navigator);
  return mod.exports;
}
const failure = code => Object.assign(new Error(code), { code });
function harness(file, hookName, initialArgs, shared = {}) {
  const cells = [], effects = [], timers = new Map(), calls = shared.calls ||= [];
  const delays = [];
  const cache = shared.cache ||= new Map();
  const responses = [], network = { onLine: true };
  let cursor = 0, dirty = true, client, args = initialArgs, timerId = 0, day = '2026-11-03', operationalDay = '2026-11-03';
  const auth = { currentUser: { uid: 'owner', metadata: { lastSignInTime: 'session-1' } } };
  const context = { user: { uid: 'owner', role: 'owner', companyId: 'farm' }, company: { id: 'farm', ownerId: 'owner', timeZone: 'UTC' } };
  const same = (a, b) => a && b && a.length === b.length && a.every((item, i) => item === b[i]);
  const memo = (fn, deps) => { const index = cursor++; if (!same(cells[index]?.deps, deps)) cells[index] = { value: fn(), deps }; return cells[index].value; };
  const react = {
    useState(initial) { const index = cursor++; cells[index] ||= { value: typeof initial === 'function' ? initial() : initial }; return [cells[index].value, value => { cells[index].value = typeof value === 'function' ? value(cells[index].value) : value; dirty = true; }]; },
    useRef(initial) { const index = cursor++; cells[index] ||= { current: initial }; return cells[index]; },
    useMemo: memo, useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect(fn, deps) { const index = cursor++; if (!same(cells[index]?.deps, deps)) { const old = cells[index]; cells[index] = { deps }; effects.push(() => { old?.cleanup?.(); cells[index].cleanup = fn(); }); } },
  };
  react.useLayoutEffect = react.useEffect;
  const sessionModule = shared.sessionModule ||= { exports: {} };
  const sessionCode = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/webSessionCache.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  if (!sessionModule.loaded) { new Function('exports', 'module', 'window', sessionCode)(sessionModule.exports, sessionModule, {}); sessionModule.loaded = true; }
  const snapshots = shared.snapshots ||= new Map();
  const modules = { '../../../shared/permissions': require('../../../shared/permissions.ts'), react, '@/lib/webSessionCache': sessionModule.exports, '@/lib/webViewCache': { readWebView: async key => shared.read ? shared.read(key) : cache.get(key) || null, readWebViewSnapshot: async key => shared.readSnapshot ? shared.readSnapshot(key) : snapshots.get(key) || null, saveWebView: async (key, value, valid, signInTime) => { if (valid && !valid()) return; cache.set(key, value); snapshots.set(key, { signInTime, savedAt: Date.now(), value }); }, removeWebView: async key => { cache.delete(key); snapshots.delete(key); }, isWebViewConnectionError: error => error.code === 'functions/unavailable' }, '@/lib/firebase': { app: {}, auth }, '@/contexts/AuthContext': { useAuth: () => context },
    './useFarmDateKey': { useFarmDateKey: (_, hour) => hour ? operationalDay : day }, './useWebRevisions': { useWebRevisions: (_, legacy) => shared.revisions || legacy || {} }, '../../../shared/farmDate': { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR: 3 },
    'firebase/functions': {
      getFunctions: (_, region = 'us-central1') => ({ region }),
      httpsCallable: ({ region }, name, options) => async data => {
        calls.push({ region, name, data, timeout: options?.timeout });
        return responses.shift() || { data: name.startsWith('getWebPondOverview') ? { ponds: [{ id: 'p' }] } : view() };
      },
    },
  };
  if (hookName === 'useWebPondOverview') modules['@/lib/webPondOverviewRequest'] = overviewRequestModule(modules['firebase/functions'], network);
  if (hookName === 'useWebFinanceView') modules['@/lib/regionalCallable'] = regionalCallableModule(modules['firebase/functions'], network);
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', 'module', 'setTimeout', 'clearTimeout', code)(name => {
    if (!(name in modules)) throw Error(name); return modules[name];
  }, mod.exports, mod, (fn, delay) => { delays.push(delay); timers.set(++timerId, fn); return timerId; }, id => timers.delete(id));
  const render = () => { dirty = false; cursor = 0; client = mod.exports[hookName](...args); while (effects.length) effects.shift()(); };
  const settle = async (runTimers = true) => {
    for (let i = 0; i < 15; i++) {
      if (dirty) render();
      if (runTimers) for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
      await Promise.resolve(); await Promise.resolve();
    }
  };
  return { context, auth, calls, delays, cache, network, settle, render, setDay: value => { day = value; dirty = true; }, setOperationalDay: value => { operationalDay = value; dirty = true; }, remount: () => { cells.forEach(cell => cell?.cleanup?.()); cells.length = 0; dirty = true; }, get client() { return client; }, response: (...values) => { responses.splice(0, responses.length, ...values); },
    rerender: next => { if (next) args = next; dirty = true; }, cleanup: () => cells.forEach(cell => cell?.cleanup?.()) };
}
function view(ids = ['a'], cursor = null) {
  return { records: ids.map(id => ({ id, type: 'expense', amount: 10 })), pageIds: ids.map(id => `expense:${id}`), recentIds: ['expense:a'],
    summary: { totalExpense: 1000, totalIncome: 2000, profit: 1000, count: 100, months: [] }, nextCursor: cursor, ponds: [{ id: 'p' }] };
}

test('finance merges older pages, keeps exact summary and canonical bills, and restarts an invalid cursor', async t => {
  const h = harness('useWebFinanceView.ts', 'useWebFinanceView', ['all', 'expenses', '', true]); t.after(h.cleanup);
  h.response({ data: view(['a'], 'expense:a') }); await h.settle();
  h.response({ data: view(['b']) }); await h.client.loadMore(); await h.settle();
  assert.deepEqual(h.client.page.map(row => row.id), ['a', 'b']);
  assert.equal(h.client.summary.totalExpense, 1000);
  assert.equal(h.calls[1].data.cursor, 'expense:a');
  assert.equal(h.calls[1].data.includePonds, false);
  h.response({ data: view(['b'], 'expense:deleted') }); await h.client.refresh(); await h.settle();
  h.response({ data: { ...view([]), resetRequired: true } }); await h.client.loadMore(); await h.settle();
  assert.equal(h.calls.at(-1).data.cursor, null);
  assert.equal(h.client.page[0].id, 'a');
});

for (const [file, hook, args, rows] of [
  ['useWebFinanceView.ts', 'useWebFinanceView', ['all', 'overview', '', true], client => client.records],
  ['useWebPondOverview.ts', 'useWebPondOverview', [true], client => client.data],
]) test(`${hook} clears account data on sign-out and rejects delayed data after permission changes`, async t => {
  const h = harness(file, hook, args); t.after(h.cleanup); await h.settle();
  assert.ok(rows(h.client).length);
  h.context.user = null; h.auth.currentUser = null; h.rerender(); await h.settle();
  assert.equal(rows(h.client).length, 0);
  h.context.user = { uid: 'owner', role: 'owner', companyId: 'farm' }; h.auth.currentUser = { uid: 'owner' };
  h.rerender(); await h.settle(false);
  assert.equal(rows(h.client).length, 0, 'signing back in must obtain a fresh authorized response');
  let resolve;
  h.response(new Promise(done => { resolve = done; })); await h.settle();
  h.context.user = { ...h.context.user, role: 'technician', permissionOverrides: { viewFinance: false } };
  h.rerender(); await h.settle(false);
  resolve({ data: hook === 'useWebPondOverview' ? { ponds: [{ id: 'stale' }] } : view(['stale']) });
  await h.settle(false);
  assert.equal(rows(h.client).length, 0);
  await h.settle();
  assert.ok(!rows(h.client).some(row => row.id === 'stale'));
});

for (const [file, hook, args, rows] of [
  ['useWebFinanceView.ts', 'useWebFinanceView', ['all', 'overview', '', true], client => client.records],
  ['useWebPondOverview.ts', 'useWebPondOverview', [true], client => client.data],
]) test(`${hook} can reopen its saved view offline; a denied response clears saved data`, async t => {
  const h = harness(file, hook, args); t.after(h.cleanup); await h.settle();
  assert.equal(h.cache.size, 1);
  h.context.user = null; h.auth.currentUser = null; h.rerender(); await h.settle();
  h.context.user = { uid: 'owner', role: 'owner', companyId: 'farm' }; h.auth.currentUser = { uid: 'owner' }; h.rerender();
  const offline = Object.assign(new Error('Offline'), { code: 'functions/unavailable' });
  h.network.onLine = false;
  h.response({ then(_, reject) { reject(offline); } }); await h.settle();
  assert.equal(h.client.saved, true);
  assert.ok(rows(h.client).length);
  h.network.onLine = true;
  const denied = Object.assign(new Error('Permission removed'), { code: 'functions/permission-denied' });
  h.response({ then(_, reject) { reject(denied); } });
  if (h.client.refresh) await h.client.refresh(); else h.client.retry();
  await h.settle();
  assert.equal(h.client.error, denied);
  assert.equal(rows(h.client).length, 0);
  assert.equal(h.cache.size, 0);
});


test('finance reuses choices across queries and caches unchanged revisits', async t => {
  const h = harness('useWebFinanceView.ts', 'useWebFinanceView', ['all', 'expenses', '', true]); t.after(h.cleanup);
  h.context.company.webFinanceRevision = 1; h.context.company.webPondChoicesRevision = 1;
  await h.settle(); assert.equal(h.calls[0].data.includePonds, true);
  h.response({ data: { ...view(['b']), ponds: undefined } });
  h.rerender(['all', 'income', 'feed', true]); await h.settle();
  assert.equal(h.calls[1].data.includePonds, false); assert.equal(h.client.ponds[0].id, 'p');
  h.rerender(['all', 'expenses', '', true]); await h.settle(); assert.equal(h.calls.length, 2);
  h.context.company.webDataRevision = 12; h.rerender(); await h.settle(); assert.equal(h.calls.length, 2);
  h.context.company.webFinanceRevision++; h.rerender(); await h.settle(); assert.equal(h.calls.length, 3); assert.equal(h.calls[2].data.includePonds, false);
  h.context.company.webPondChoicesRevision++; h.rerender(); await h.settle(); assert.equal(h.calls[3].data.includePonds, true);
  await h.client.refresh({ type: 'expense', id: 'a' }); await h.settle(); assert.equal(h.calls.at(-1).data.includePonds, true);
});

test('pond overview refreshes on relevant revision and farm date, but not unrelated revision', async t => {
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true]); t.after(h.cleanup);
  h.context.company.webPondRevision = 1; h.context.company.webDataRevision = 1;
  await h.settle(); h.context.company.webDataRevision++; h.rerender(); await h.settle(); assert.equal(h.calls.length, 1);
  h.context.company.webPondRevision++; h.rerender(); await h.settle(); assert.equal(h.calls.length, 2);
  h.setDay('2026-11-04'); await h.settle(); assert.equal(h.calls.length, 3);
  h.setOperationalDay('2026-11-04'); await h.settle(); assert.equal(h.calls.length, 4);
});

test('session cache deduplicates requests and rejects writes after clearing', async () => {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/webSessionCache.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('exports', 'module', 'window', code)(mod.exports, mod, {});
  const cache = mod.exports; let resolve, count = 0;
  const fetcher = () => { count++; return new Promise(done => { resolve = done; }); };
  const generation = cache.webSessionGeneration('finance');
  const first = cache.requestWebSession('[\"finance\"]', fetcher), second = cache.requestWebSession('[\"finance\"]', fetcher);
  assert.equal(count, 1); cache.clearWebSessionCache(); resolve('old');
  assert.equal(await first, 'old'); assert.equal(await second, 'old');
  cache.writeWebSession('[\"finance\"]', 'old', generation); assert.equal(cache.readWebSession('[\"finance\"]'), undefined);
});


for (const [file, hook, args] of [['useWebFinanceView.ts', 'useWebFinanceView', ['all', 'overview', '', true]], ['useWebPondOverview.ts', 'useWebPondOverview', [true]]]) {
  test(`${hook} remount shares cache and concurrent consumers share a request`, async t => {
    const shared = {}; const a = harness(file, hook, args, shared), b = harness(file, hook, args, shared); t.after(a.cleanup); t.after(b.cleanup);
    let resolve; a.response(new Promise(done => { resolve = done; })); await a.settle(); await b.settle();
    assert.equal(shared.calls.length, 1); resolve({ data: hook === 'useWebPondOverview' ? { ponds: [{ id: 'p' }] } : view() });
    await a.settle(); await b.settle(); a.remount(); await a.settle(); assert.equal(shared.calls.length, 1);
  });
}

test('session cache expires and evicts oldest entries', () => {
  const mod = { exports: {} }; let now = 1000;
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/webSessionCache.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('exports', 'module', 'window', 'Date', code)(mod.exports, mod, {}, { now: () => now });
  const cache = mod.exports; const key = n => JSON.stringify(['finance', n]);
  for (let n = 0; n < 41; n++) cache.writeWebSession(key(n), n);
  assert.equal(cache.readWebSession(key(0)), undefined); assert.equal(cache.readWebSession(key(1)), 1);
  now += 60000; assert.equal(cache.readWebSession(key(1)), undefined);
});


test('finance refresh replaces old choices and rejects an older in-flight result', async t => {
  const h = harness('useWebFinanceView.ts', 'useWebFinanceView', ['all', 'expenses', '', true]); t.after(h.cleanup);
  let resolve; h.response(new Promise(done => { resolve = done; })); await h.settle();
  h.response({ data: { ...view(['new']), ponds: [{ id: 'new-pond' }] } }); await h.client.refresh({ type: 'expense', id: 'new' }); await h.settle();
  resolve({ data: { ...view(['old']), ponds: [{ id: 'old-pond' }] } }); await h.settle();
  assert.equal(h.client.records[0].id, 'new'); assert.equal(h.client.ponds[0].id, 'new-pond');
  h.remount(); await h.settle(); assert.equal(h.client.records[0].id, 'new'); assert.equal(h.client.ponds[0].id, 'new-pond');
});

test('late offline fallback cannot overwrite a successful refresh', async t => {
  const shared = {}; const h = harness('useWebFinanceView.ts', 'useWebFinanceView', ['all', 'expenses', '', true], shared); t.after(h.cleanup);
  let resolve; shared.read = () => new Promise(done => { resolve = done; });
  const offline = Object.assign(new Error('Offline'), { code: 'functions/unavailable' });
  h.network.onLine = false;
  h.response(Promise.reject(offline)); await h.settle();
  h.network.onLine = true;
  h.response({ data: view(['new']) }); await h.client.refresh(); await h.settle();
  resolve(view(['old'])); await h.settle(); assert.equal(h.client.records[0].id, 'new'); assert.equal(h.client.saved, false);
});

test('a shared denied request stops all finance consumers without retry loops', async t => {
  const shared = {}, args = ['all', 'expenses', '', true];
  const a = harness('useWebFinanceView.ts', 'useWebFinanceView', args, shared), b = harness('useWebFinanceView.ts', 'useWebFinanceView', args, shared);
  t.after(a.cleanup); t.after(b.cleanup);
  let reject; a.response(new Promise((_, fail) => { reject = fail; })); await a.settle(); await b.settle();
  reject(Object.assign(new Error('Denied'), { code: 'functions/permission-denied' }));
  await a.settle(); await b.settle();
  assert.equal(shared.calls.length, 1); assert.equal(a.client.error.message, 'Denied'); assert.equal(b.client.error.message, 'Denied');
  assert.equal(a.client.loading, false); assert.equal(b.client.loading, false);
});


test('returning pond cards use a confirmed member’s saved view and still request one live overview', async t => {
  const shared = {};
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true], shared);
  t.after(h.cleanup);
  await h.settle();
  shared.sessionModule.exports.clearWebSessionCache('ponds');
  h.remount();
  h.context.companyLoading = true;
  await h.settle(false);
  assert.deepEqual(h.client.data, []);
  h.context.companyLoading = false;
  h.rerender();
  await h.settle(false);
  assert.equal(h.client.saved, true);
  assert.ok(h.client.savedAt);
  assert.equal(h.calls.length, 1);
  h.response({ data: { ponds: [{ id: 'fresh' }] } });
  await h.settle();
  assert.equal(h.calls.length, 2);
  assert.equal(h.client.saved, false);
  assert.deepEqual(h.client.data, [{ id: 'fresh' }]);
});

test('late disk results cannot replace live pond cards or restore a denied view', async t => {
  for (const deny of [false, true]) {
    let complete;
    const shared = { readSnapshot: () => new Promise(resolve => { complete = resolve; }) };
    const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true], shared);
    t.after(h.cleanup);
    if (deny) h.response({ then(_, reject) { reject(Object.assign(new Error('Denied'), { code: 'functions/permission-denied' })); } });
    await h.settle();
    complete({ value: [{ id: 'old' }], savedAt: Date.now(), signInTime: 'session-1' });
    await h.settle();
    assert.deepEqual(h.client.data, deny ? [] : [{ id: 'p' }]);
    assert.equal(Boolean(h.client.error), deny);
  }
});


test('eager pond previews reject a new login, a removed team member, or revoked farm access', async t => {
  for (const change of [
    h => { h.auth.currentUser.metadata.lastSignInTime = 'new-session'; },
    h => { h.context.company.ownerId = 'other'; h.context.company.teamMembers = []; },
    h => { h.context.user.founderAccessSuspended = true; },
  ]) {
    const shared = { readSnapshot: async () => ({ value: [{ id: 'private' }], savedAt: Date.now(), signInTime: 'session-1' }) };
    const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true], shared);
    t.after(h.cleanup);
    change(h);
    await h.settle(false);
    assert.deepEqual(h.client.data, []);
    assert.equal(h.client.saved, false);
  }
});

test('a first pond request starts next tick; revision bursts retain their debounce', async t => {
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true]);
  t.after(h.cleanup);
  await h.settle();
  assert.deepEqual(h.delays, [0]);
  h.context.company.webPondRevision = 1;
  h.rerender(); await h.settle(false);
  h.context.company.webPondRevision++;
  h.rerender(); await h.settle();
  assert.deepEqual(h.delays, [0, 100, 100]);
  assert.equal(h.calls.length, 2);
});

test('pond overview defaults to Singapore, retries a transient failure once on Iowa, and tries Singapore again next time', async t => {
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true]);
  t.after(h.cleanup);
  await h.settle();
  assert.deepEqual(h.calls, [{ region: 'asia-southeast1', name: 'getWebPondOverviewSingapore', data: { companyId: 'farm' }, timeout: 5000 }]);
  h.response({ then(_, reject) { reject(failure('functions/unavailable')); } }, { data: { ponds: [{ id: 'iowa' }] } });
  h.client.retry();
  await h.settle();
  assert.deepEqual(h.calls.slice(1), [
    { region: 'asia-southeast1', name: 'getWebPondOverviewSingapore', data: { companyId: 'farm' }, timeout: 5000 },
    { region: 'us-central1', name: 'getWebPondOverview', data: { companyId: 'farm' }, timeout: 5000 },
  ]);
  assert.deepEqual(h.client.data, [{ id: 'iowa' }]);
  assert.equal(h.client.error, null);
  h.client.retry();
  await h.settle();
  assert.equal(h.calls.length, 4);
  assert.equal(h.calls[3].region, 'asia-southeast1');
});

test('pond overview does not retry permission, auth, scope, missing endpoint, quota or ambiguous internal errors', async t => {
  for (const code of ['functions/permission-denied', 'functions/unauthenticated', 'functions/invalid-argument', 'functions/not-found', 'functions/resource-exhausted', 'functions/internal', 'auth/network-request-failed']) {
    const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true]);
    t.after(h.cleanup);
    const problem = failure(code);
    h.response({ then(_, reject) { reject(problem); } });
    await h.settle();
    assert.deepEqual(h.calls.map(call => call.region), ['asia-southeast1'], code);
    assert.equal(h.client.error, problem);
    assert.deepEqual(h.client.data, []);
  }
});

test('pond overview surfaces the Iowa error without retrying again after a transient Singapore failure', async t => {
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true]);
  t.after(h.cleanup);
  const denial = failure('functions/permission-denied');
  h.response({ then(_, reject) { reject(failure('functions/deadline-exceeded')); } }, { then(_, reject) { reject(denial); } });
  await h.settle();
  assert.deepEqual(h.calls.map(call => call.region), ['asia-southeast1', 'us-central1']);
  assert.equal(h.client.error, denial);
  assert.deepEqual(h.client.data, []);
});

test('pond overview does not start Iowa after the signed-in session or permission scope changes', async t => {
  for (const invalidate of [
    (_, h) => { h.auth.currentUser = null; h.context.user = null; h.rerender(); },
    (_, h) => { h.auth.currentUser.metadata.lastSignInTime = 'new-session'; },
    shared => { shared.sessionModule.exports.clearWebSessionCache('ponds'); },
    (_, h) => { h.network.onLine = false; },
  ]) {
    const shared = {};
    const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true], shared);
    t.after(h.cleanup);
    let reject;
    h.response(new Promise((_, fail) => { reject = fail; }));
    await h.settle();
    invalidate(shared, h);
    reject(failure('functions/unavailable'));
    await h.settle(false);
    assert.deepEqual(h.calls.map(call => call.region), ['asia-southeast1']);
  }
});

test('overview client cannot keep waiting past ten seconds or start fallback after its overall deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  let reject;
  const app = {};
  const request = overviewRequestModule({
    getFunctions: (currentApp, region = 'us-central1') => { assert.equal(currentApp, app); return { region }; },
    httpsCallable: ({ region }, name) => () => {
      calls.push({ region, name });
      return new Promise((_, fail) => { reject = fail; });
    },
  }, { onLine: true });
  let settled = false;
  const response = request.requestWebPondOverview(app, 'farm', () => true).finally(() => { settled = true; });
  const result = assert.rejects(response, { code: 'functions/deadline-exceeded' });
  t.mock.timers.tick(9999);
  await Promise.resolve();
  assert.equal(settled, false);
  assert.equal(calls.length, 1);
  t.mock.timers.tick(1);
  await result;
  assert.equal(settled, true);
  reject(failure('functions/deadline-exceeded'));
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(calls, [{ region: 'asia-southeast1', name: 'getWebPondOverviewSingapore' }]);
});

test('finance view defaults to Singapore and falls back to Iowa on regional errors when online', async t => {
  const h = harness('useWebFinanceView.ts', 'useWebFinanceView', ['all', 'expenses', '', true]);
  t.after(h.cleanup);
  await h.settle();
  assert.equal(h.calls[0].region, 'asia-southeast1');
  assert.equal(h.calls[0].name, 'getWebFinanceViewSingapore');
  assert.equal(h.calls[0].timeout, 540000);

  for (const code of ['functions/not-found', 'functions/unavailable', 'functions/deadline-exceeded']) {
    const start = h.calls.length;
    h.response({ then(_, reject) { reject(failure(code)); } }, { data: view([code]) });
    await h.client.refresh();
    await h.settle();
    assert.deepEqual(
      h.calls.slice(start).map(call => [call.region, call.name]),
      [['asia-southeast1', 'getWebFinanceViewSingapore'], ['us-central1', 'getWebFinanceView']],
      code,
    );
    assert.equal(h.client.records[0].id, code);
  }

  for (const code of ['functions/internal', 'functions/permission-denied']) {
    const start = h.calls.length;
    h.response({ then(_, reject) { reject(failure(code)); } });
    await h.client.refresh();
    await h.settle();
    assert.deepEqual(
      h.calls.slice(start).map(call => [call.region, call.name]),
      [['asia-southeast1', 'getWebFinanceViewSingapore']],
      code,
    );
  }
});

test('pond overview waits briefly while meta/revisions loads on cold start and fires once with the live revision', async t => {
  const pendingRevisions = {};
  Object.defineProperty(pendingRevisions, '__revisionsPending', { value: true, enumerable: false });
  const shared = { revisions: pendingRevisions };
  const h = harness('useWebPondOverview.ts', 'useWebPondOverview', [true], shared);
  t.after(h.cleanup);
  await h.settle(false);
  assert.deepEqual(h.delays, [250]);
  assert.equal(h.calls.length, 0);

  // Live meta/revisions arrives before the fallback window expires.
  shared.revisions = { webPondRevision: 42 };
  h.rerender();
  await h.settle();
  assert.deepEqual(h.delays, [250, 0]);
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.calls[0].data, { companyId: 'farm', revision: 42 });
});
