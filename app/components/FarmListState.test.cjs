const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
const { loadModule } = require('../../scripts/test-module.cjs');

function renderState() {
  const sync = { syncStatus: { isOnline: false }, pondLoad: 'loading', retryPonds() {} };
  const jsx = (type, props) => typeof type === 'function' ? type(props) : { type, ...props };
  const mocks = {
    react: { useEffect() {}, useState: init => [init()] },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { Animated: { View: 'View', Value: class {} }, View: 'View', Text: 'Text', TouchableOpacity: 'Button', StyleSheet: { create: value => value } },
    '../../constants/Colors': { farmSurfaceColors: {} },
    '../../context/LanguageContext': { useLanguage: () => ({ currentLanguage: 'en' }) },
    '../hooks/useFirebaseSync': { useFirebaseSync: () => sync },
  };
  const code = ts.transpileModule(fs.readFileSync(__dirname + '/FarmListState.tsx', 'utf8'), {
    fileName: 'FarmListState.tsx',
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const api = {};
  new Function('require', 'exports', code)(name => mocks[name], api);
  return { sync, render: api.useFarmListState };
}

test('slow startup, cached records, confirmed empty, offline and retry', () => {
  const { sync, render } = renderState();
  for (const layout of ['ponds', 'feed', 'water', 'dashboard', 'stock', 'assets']) {
    assert.equal(render(layout, false).placeholder.accessibilityState.busy, true);
    assert.equal(render(layout, true).blocked, false);
  }
  sync.syncStatus.networkKnown = true;
  assert.equal(render('ponds', false).placeholder, null);
  assert.equal(render('ponds', false).notice.children[0].children, 'Offline');
  assert.equal(render('ponds', true).blocked, false);
  assert.ok(render('ponds', true).notice);
  sync.syncStatus.isOnline = true;
  sync.pondLoad = 'failed';
  let retries = 0;
  sync.retryPonds = () => retries++;
  render('ponds', false).notice.children[1].onPress();
  assert.equal(retries, 1);
  assert.equal(render('ponds', true).blocked, false);
  sync.pondLoad = 'ready';
  assert.equal(render('ponds', false).blocked, false);
  assert.equal(render('stock', false, { ready: false, failed: false }).blocked, true);
});

test('inventory waits for each server result and retries without losing shared subscribers', async () => {
  const watchers = [];
  const { useFeedAdditiveStore: store } = loadModule('app/store/feedAdditiveStore.ts', {
    '../../config/firebase': { auth: { currentUser: { uid: 'test' } } },
    '../services/notificationService': {}, './pondStore': {}, '../services/firebaseSync/useSyncListeners': {},
    '../services/offlineWorkspace': {
      loadOfflineCollectionWithMutations: async () => [],
      overlayOfflineMutations: async rows => rows, persistOfflineCollection: async () => {},
    },
    'firebase/firestore': {
      collection: (...args) => args.at(-1), query: ref => ref, where() {},
      onSnapshot(name, options, next, error) {
        const w = { name, next, error, active: true };
        watchers.push(w);
        return () => { w.active = false; };
      },
    },
  }, { console: { error() {} } });
  const release = store.getState().initializeForCompany('farm');
  const other = store.getState().initializeForCompany('farm');
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const empty = fromCache => ({ docs: [], metadata: { fromCache } });
  watchers[0].next(empty(true));
  watchers[1].next(empty(false));
  await settle();
  assert.equal(store.getState().feedLoad, 'loading');
  assert.equal(store.getState().additiveLoad, 'ready');
  watchers[0].error(new Error('failed'));
  assert.equal(store.getState().feedLoad, 'failed');
  store.getState().retryInventory();
  release();
  assert.equal(watchers.filter(w => w.active).length, 2);
  watchers[2].next(empty(false));
  await settle();
  assert.equal(store.getState().feedLoad, 'ready');
  other();
  assert.equal(watchers.filter(w => w.active).length, 0);
});

test('assets ignore an empty local snapshot and keep one shared listener after retry', async () => {
  const watchers = [];
  const { useAssetStore: store } = loadModule('app/store/assetStore.ts', {
    '../../config/firebase': { auth: { currentUser: { uid: 'test' } } },
    '../services/notificationService': {}, './pondStore': {}, 'firebase/storage': {},
    '../services/offlineWorkspace': {
      subscribeToAssetUploads: () => () => {}, loadOfflineCollectionWithMutations: async () => [],
      overlayOfflineMutations: async rows => rows, persistOfflineCollection: async () => {},
    },
    'firebase/firestore': {
      collection() {}, query() {}, where() {}, Timestamp: class {},
      onSnapshot(ref, options, next, error) {
        const w = { next, error, active: true };
        watchers.push(w);
        return () => { w.active = false; };
      },
    },
  }, { console: { log() {}, error() {} } });
  const release = await store.getState().initializeForCompany('farm');
  const other = await store.getState().initializeForCompany('farm');
  const empty = fromCache => ({ metadata: { fromCache }, forEach() {} });
  watchers[0].next(empty(true));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(store.getState().loading, true);
  watchers[0].error(new Error('lost access'));
  assert.ok(store.getState().error);
  store.getState().retryAssets();
  release();
  assert.equal(watchers.filter(w => w.active).length, 1);
  watchers[1].next(empty(false));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(store.getState().loading, false);
  assert.equal(store.getState().error, null);
  other();
  assert.equal(watchers[1].active, false);
});
