const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function harness(file, hookName, initialArgs) {
  const cells = [], effects = [], timers = new Map(), calls = [];
  const cache = new Map();
  let cursor = 0, dirty = true, client, args = initialArgs, nextResponse, timerId = 0;
  const auth = { currentUser: { uid: 'owner' } };
  const context = { user: { uid: 'owner', role: 'owner', companyId: 'farm' }, company: { id: 'farm', ownerId: 'owner', timeZone: 'UTC' } };
  const same = (a, b) => a && b && a.length === b.length && a.every((item, i) => item === b[i]);
  const memo = (fn, deps) => { const index = cursor++; if (!same(cells[index]?.deps, deps)) cells[index] = { value: fn(), deps }; return cells[index].value; };
  const react = {
    useState(initial) { const index = cursor++; cells[index] ||= { value: typeof initial === 'function' ? initial() : initial }; return [cells[index].value, value => { cells[index].value = typeof value === 'function' ? value(cells[index].value) : value; dirty = true; }]; },
    useRef(initial) { const index = cursor++; cells[index] ||= { current: initial }; return cells[index]; },
    useMemo: memo, useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect(fn, deps) { const index = cursor++; if (!same(cells[index]?.deps, deps)) { const old = cells[index]; cells[index] = { deps }; effects.push(() => { old?.cleanup?.(); cells[index].cleanup = fn(); }); } },
  };
  const modules = { react, '@/lib/webViewCache': { readWebView: async key => cache.get(key) || null, saveWebView: async (key, value) => { cache.set(key, value); }, removeWebView: async key => { cache.delete(key); }, isWebViewConnectionError: error => error.code === 'functions/unavailable' }, '@/lib/firebase': { app: {}, auth }, '@/contexts/AuthContext': { useAuth: () => context },
    './useFarmDateKey': { useFarmDateKey: () => '2026-11-03' }, '../../../shared/farmDate': { FARM_OPERATIONAL_DAY_ROLLOVER_HOUR: 3 },
    'firebase/functions': { getFunctions: () => ({}), httpsCallable: (_, name) => async data => { calls.push({ name, data }); const result = nextResponse; nextResponse = undefined; return result || { data: name === 'getWebPondOverview' ? { ponds: [{ id: 'p' }] } : view() }; } },
  };
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', 'module', 'setTimeout', 'clearTimeout', code)(name => {
    if (!(name in modules)) throw Error(name); return modules[name];
  }, mod.exports, mod, fn => { timers.set(++timerId, fn); return timerId; }, id => timers.delete(id));
  const render = () => { dirty = false; cursor = 0; client = mod.exports[hookName](...args); while (effects.length) effects.shift()(); };
  const settle = async (runTimers = true) => {
    for (let i = 0; i < 15; i++) {
      if (dirty) render();
      if (runTimers) for (const [id, fn] of [...timers]) { timers.delete(id); fn(); }
      await Promise.resolve(); await Promise.resolve();
    }
  };
  return { context, auth, calls, cache, settle, render, get client() { return client; }, response: response => { nextResponse = response; },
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
  h.response({ then(_, reject) { reject(offline); } }); await h.settle();
  assert.equal(h.client.saved, true);
  assert.ok(rows(h.client).length);
  const denied = Object.assign(new Error('Permission removed'), { code: 'functions/permission-denied' });
  h.response({ then(_, reject) { reject(denied); } });
  if (h.client.refresh) await h.client.refresh(); else h.client.retry();
  await h.settle();
  assert.equal(h.client.error, denied);
  assert.equal(rows(h.client).length, 0);
  assert.equal(h.cache.size, 0);
});
