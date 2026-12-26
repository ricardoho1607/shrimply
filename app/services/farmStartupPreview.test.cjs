const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const vm = require('node:vm');
require('../../scripts/register-typescript.cjs');

const { createAuthBootstrapSnapshot, getFarmStartupPreviewKey, isUserScopedCacheKey, isUserPendingWorkKey } = require('../../shared/farmCache.ts');
const { canPreviewFarmStartup, createFarmStartupPreview, parseFarmStartupPreview } = require('../../shared/farmStartupPreview.ts');

const now = Date.now();
const OWNER = { uid: 'owner', email: 'owner@example.test', emailVerified: true };
const company = { id: 'farm', ownerId: OWNER.uid, companyName: 'Test farm', farmType: 'shrimp', primaryLocation: 'Muncar' };
const profile = { uid: OWNER.uid, companyId: company.id, role: 'owner', hasCompletedSetup: true };
const bootstrap = (user = profile, farm = company) =>
  createAuthBootstrapSnapshot(user.uid, farm.id, user, farm);
const summary = createFarmStartupPreview(OWNER.uid, company.id,
  [{ id: 'pond-2', pondName: 'Pond 2', pondArea: 400 }], now);
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const flush = () => new Promise(resolve => setImmediate(resolve));

test('preview contains bounded display information, never histories or editable farm state', () => {
  const source = Array.from({ length: 20 }, (_, i) => ({
    id: String(i + 1), pondName: 'Pond ' + (i + 1), pondArea: 1200,
    samplings: [{ secret: 'not a preview field' }], cycleStatus: i === 0 ? 'ended' : 'active',
  })).reverse();
  const snapshot = createFarmStartupPreview(OWNER.uid, company.id, source, now);
  assert.equal(snapshot.activePondCount, 19);
  assert.equal(snapshot.ponds.length, 12);
  assert.equal(snapshot.ponds[0].name, 'Pond 2');
  assert.deepEqual(Object.keys(snapshot.ponds[0]), ['id', 'name', 'area']);
  const raw = JSON.stringify(snapshot);
  assert.deepEqual(parseFarmStartupPreview(raw, OWNER.uid, company.id, now), snapshot);
  assert.equal(parseFarmStartupPreview(raw, 'other', company.id, now), null);
  assert.equal(parseFarmStartupPreview(raw, OWNER.uid, 'other', now), null);
  assert.equal(parseFarmStartupPreview(raw, OWNER.uid, company.id, now + 7 * 86_400_000 + 1), null);
  assert.equal(parseFarmStartupPreview('{}', OWNER.uid, company.id, now), null);
  assert.equal(parseFarmStartupPreview(JSON.stringify({ ...snapshot, ponds: [{ id: '1', name: 'X', area: -1 }] }), OWNER.uid, company.id, now), null);
});

test('only the previously saved, verified owner of this farm receives the early preview; logout clears its key', () => {
  assert.equal(canPreviewFarmStartup(bootstrap(), OWNER), true);
  assert.equal(canPreviewFarmStartup(bootstrap(), { ...OWNER, emailVerified: false }), false);
  assert.equal(canPreviewFarmStartup(bootstrap(), { ...OWNER, uid: 'other' }), false);
  assert.equal(canPreviewFarmStartup(bootstrap({ ...profile, role: 'technician' }), OWNER), false);
  assert.equal(canPreviewFarmStartup(bootstrap({ ...profile, role: 'buyer' }), OWNER), false);
  assert.equal(canPreviewFarmStartup(bootstrap({ ...profile, hasCompletedSetup: false }), OWNER), false);
  assert.equal(canPreviewFarmStartup(bootstrap({ ...profile, founderAccessSuspended: true }), OWNER), false);
  assert.equal(canPreviewFarmStartup(bootstrap(profile, { ...company, ownerId: 'other' }), OWNER), false);
  assert.equal(canPreviewFarmStartup(bootstrap(profile, { ...company, id: 'other' }), OWNER), false);
  const key = getFarmStartupPreviewKey(OWNER.uid, company.id);
  assert.equal(isUserScopedCacheKey(key, OWNER.uid), true);
  assert.equal(isUserScopedCacheKey(key, 'other'), false);
  assert.equal(isUserPendingWorkKey(key, OWNER.uid), false);
});

// Extract and exercise the actual production effect with controllable Firebase and disk responses.
const filename = path.resolve(__dirname, '../../context/AuthContext.tsx');
const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let body;
(function find(node) {
  if (ts.isCallExpression(node) && node.expression.getText(source) === 'useEffect'
    && node.arguments[0]?.getText(source).includes('loadActiveAuthBootstrap(uid)')) body = node.arguments[0].getText(source);
  ts.forEachChild(node, find);
})(source);
assert.ok(body, 'auth startup must have an effect to run');
const code = ts.transpileModule('(' + body + ')', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const userDoc = (data, fromCache = false) => ({
  id: OWNER.uid, metadata: { fromCache }, exists: () => !!data, data: () => data,
});

function authHarness() {
  const auth = { currentUser: null };
  let state = { data: [], activeFarm: null, initializing: true, preview: null };
  let onAuth;
  const attached = [], reads = [], invalidations = [], skips = [];
  const activeBootstrap = deferred(), preview = deferred(), full = deferred();
  const set = key => value => { state = { ...state, [key]: value }; };
  const clearAllAccountStores = () => { state = { ...state, data: [], fullFarm: null, fullUser: null }; };
  const run = vm.runInNewContext(code, {
    auth, db: {}, authGenerationRef: { current: 0 }, previousCompanyRef: { current: null },
    Platform: { OS: 'android' }, console: { error() {}, warn() {} }, Date,
    onAuthStateChanged(_auth, listener) { onAuth = listener; return () => {}; },
    doc(_db, ...parts) { return parts.join('/'); },
    onSnapshot(ref, optionsOrOnNext, onNextOrOnError, maybeOnError) {
      const hasOptions = typeof optionsOrOnNext !== 'function';
      const options = hasOptions ? optionsOrOnNext : undefined;
      const onNext = hasOptions ? onNextOrOnError : optionsOrOnNext;
      const onError = hasOptions ? maybeOnError : onNextOrOnError;
      attached.push({ ref, options, onNext, onError });
      return () => {};
    },
    setupCompanyListener(user, isCurrent) { if (isCurrent()) set('activeFarm')(user.companyId); return () => {}; },
    usePondStore: { getState: () => ({
      ponds: state.data, currentCompanyId: state.fullFarm, farmCacheUserId: state.fullUser, farmCacheStatus: state.data.length ? 'ready' : 'miss',
      clearData: () => set('data')([]),
    }) },
    enableFarmCacheForUser() {},
    clearPendingTokenRefresh() {},
    maybeScheduleClaimsTokenRefresh() {},
    loadActiveAuthBootstrap: () => activeBootstrap.promise,
    loadCompanyAuthBootstrap: async () => null,
    loadFarmStartupPreview(uid, farm) { reads.push(['preview', uid, farm]); return preview.promise; },
    hydrateFarmCache: async (uid, farm, _tz, isCurrent) => {
      reads.push(['full', uid, farm]);
      const records = await full.promise;
      if (!isCurrent()) { skips.push(farm); return false; }
      if (farm !== company.id) return false;
      state = { ...state, data: records, fullFarm: farm, fullUser: uid };
      return records.length > 0;
    },
    removeFarmCache(uid, farm) { invalidations.push(['farm', uid, farm]); },
    removeAuthBootstrap(uid, farm) { invalidations.push(['bootstrap', uid, farm]); },
    persistAuthBootstrap: async () => {},
    setDoc: async () => {},
    clearAllAccountStores,
    setFarmStartupPreview: set('preview'), setUser: set('user'), setCompany: set('company'), setInitializing: set('initializing'),
    setEmailVerified: set('verified'), setCachedFarmAvailable: set('cached'), setCompanyResolved: set('resolved'),
    canPreviewFarmStartup,
  });
  const cleanup = run();
  return { auth, attached, reads, invalidations, skips, activeBootstrap, preview, full, cleanup,
    change: user => { auth.currentUser = user; onAuth(user); },
    get state() { return state; },
  };
}

test('live profile begins before disk; the read-only list can show before full offline records', async t => {
  const h = authHarness(); t.after(h.cleanup); h.change(OWNER);
  assert.equal(h.attached[0].ref, 'users/owner');
  assert.deepEqual(h.reads, []);
  h.activeBootstrap.resolve(bootstrap()); await flush();
  assert.deepEqual(h.reads, [['preview', OWNER.uid, company.id], ['full', OWNER.uid, company.id]]);
  h.preview.resolve(summary); await flush();
  assert.equal(h.state.preview.ponds[0].name, 'Pond 2');
  assert.equal(h.state.initializing, true);
  assert.equal(h.state.user, null);
  assert.deepEqual(h.state.data, []);
  const saved = [{ id: 'pond-2', samplings: [{ id: 'existing' }, { id: 'saved-offline-edit' }] }];
  h.full.resolve(saved); await flush();
  assert.equal(h.state.preview, null);
  assert.equal(h.state.initializing, false);
  assert.equal(h.state.company.id, company.id);
  assert.deepEqual(h.state.data, saved);
});

test('late preview cannot displace a fast full restore', async t => {
  const h = authHarness(); t.after(h.cleanup); h.change(OWNER);
  h.activeBootstrap.resolve(bootstrap()); await flush();
  h.full.resolve([{ id: 'pond' }]); await flush();
  h.preview.resolve(summary); await flush();
  assert.equal(h.state.preview, null);
  assert.equal(h.state.company.id, company.id);
});

test('Firebase permission denial suppresses both pending private reads and purges their farm scope', async t => {
  const h = authHarness(); t.after(h.cleanup); h.change(OWNER);
  h.activeBootstrap.resolve(bootstrap()); await flush();
  h.attached[0].onError({ code: 'permission-denied' });
  h.preview.resolve(summary);
  h.full.resolve([{ id: 'other-data' }]); await flush();
  assert.equal(h.state.preview, null);
  assert.equal(h.state.company, null);
  assert.equal(h.state.data.length, 0);
  assert.deepEqual(h.skips, [company.id]);
  assert.deepEqual(h.invalidations, [['farm', OWNER.uid, company.id], ['bootstrap', OWNER.uid, company.id]]);
});

test('a verified profile moving farms removes the previous preview and cannot inherit old farm history', async t => {
  const h = authHarness(); t.after(h.cleanup); h.change(OWNER);
  h.activeBootstrap.resolve(bootstrap()); await flush();
  h.preview.resolve(summary); await flush();
  assert.equal(h.state.preview.companyId, company.id);
  const remote = h.attached[0].onNext(userDoc({ ...profile, companyId: 'new-farm' }));
  assert.equal(h.state.preview, null);
  h.full.resolve([{ id: 'other-data' }]); await remote;
  assert.equal(h.state.activeFarm, 'new-farm');
  assert.equal(h.state.data.length, 0);
  assert.deepEqual(h.skips, [company.id]);
});

test('sign-out and an unverified replacement cannot repaint a delayed private preview', async t => {
  const h = authHarness(); t.after(h.cleanup);
  h.change(null); assert.equal(h.attached.length, 0);
  h.change(OWNER);
  h.activeBootstrap.resolve(bootstrap()); await flush();
  h.change(null);
  h.change({ uid: 'replacement', emailVerified: false });
  h.preview.resolve(summary);
  h.full.resolve([{ id: 'other-data' }]); await flush();
  assert.equal(h.state.preview, null);
  assert.equal(h.state.data.length, 0);
  assert.equal(h.reads.filter(([kind]) => kind === 'preview').length, 1);
});

test('first sign-in without a saved farm still hands off through the live company listener', async t => {
  const h = authHarness(); t.after(h.cleanup); h.change(OWNER);
  const remote = h.attached[0].onNext(userDoc(profile));
  h.activeBootstrap.resolve(null);
  h.full.resolve([]);
  await remote;
  assert.equal(h.state.preview, null);
  assert.equal(h.state.activeFarm, company.id);
  assert.equal(h.state.initializing, false);
});

test('farm revocation waits for a pending full and preview write, then removes them without touching edits', async () => {
  const { loadModule } = require('../../scripts/test-module.cjs');
  const { getFarmCacheKey, getPendingSyncKey } = require('../../shared/farmCache.ts');
  const fullKey = getFarmCacheKey(OWNER.uid, company.id);
  const previewKey = getFarmStartupPreviewKey(OWNER.uid, company.id);
  const pendingKey = getPendingSyncKey(OWNER.uid, company.id);
  const disk = new Map([[pendingKey, 'unsubmitted edit']]);
  const writeGate = deferred();
  let captured;
  const { scheduleFarmCachePersist, flushFarmCachePersist, removeFarmCache } = loadModule('app/services/farmCache.ts', {
    '../store/pondStore': { usePondStore: {}, normalizePondLifecycle: pond => pond },
    './protectedStorage': {
      async writeProtectedItem(_user, key, raw) {
        if (key === fullKey) await writeGate.promise;
        disk.set(key, raw);
      },
      async removeProtectedItem(key) { disk.delete(key); },
    },
  }, {
    __DEV__: false,
    setTimeout(fn) { captured = fn; return 1; },
    clearTimeout() { captured = undefined; },
  });
  scheduleFarmCachePersist(OWNER.uid, company.id, {
    ponds: [{ id: 'pond', pondName: 'Pond 1', pondArea: 400, samplings: [{ id: 'history' }] }],
    physicalPonds: [], cycles: [], harvestRecords: [],
  }, now);
  assert.equal(typeof captured, 'function');
  const write = flushFarmCachePersist(OWNER.uid, company.id);
  const remove = removeFarmCache(OWNER.uid, company.id);
  writeGate.resolve();
  await Promise.all([write, remove]);
  assert.equal(disk.has(fullKey), false);
  assert.equal(disk.has(previewKey), false);
  assert.equal(disk.get(pendingKey), 'unsubmitted edit');
});
