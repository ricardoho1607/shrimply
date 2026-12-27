const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadModule } = require('../scripts/test-module.cjs');
const {
  createOfflineMutationQueue,
  parseOfflineMutationQueue,
} = require('../shared/offlineWorkspace.ts');

const root = path.resolve(__dirname, '..');

test('runtime IDs are synced across config, Android, and iOS', () => {
  const appConfig = fs.readFileSync(path.join(root, 'app.config.js'), 'utf8');
  const androidStrings = fs.readFileSync(path.join(root, 'android/app/src/main/res/values/strings.xml'), 'utf8');
  const iosPlist = fs.readFileSync(path.join(root, 'ios/investashrimp/Supporting/Expo.plist'), 'utf8');

  const defaultRuntime = appConfig.match(/^\s*runtimeVersion:\s*'([^']+)'/m)?.[1];
  const androidRuntime = appConfig.match(/android:\s*\{[\s\S]*?runtimeVersion:\s*'([^']+)'/)?.[1];
  const stringsRuntime = androidStrings.match(/<string name="expo_runtime_version">([^<]+)<\/string>/)?.[1];
  const plistRuntime = iosPlist.match(/<key>EXUpdatesRuntimeVersion<\/key>\s*<string>([^<]+)<\/string>/)?.[1];

  // Builds without the native push module must not receive older updates that import it.
  assert.ok(defaultRuntime);
  assert.notEqual(defaultRuntime, '3.3.1-sdk58');
  assert.equal(plistRuntime, defaultRuntime);
  assert.ok(androidRuntime);
  assert.notEqual(androidRuntime, '3.3.1-sdk58-google-sign-in');
  assert.equal(stringsRuntime, androidRuntime);
});

test('legacy SOP links redirect to the main tabs', () => {
  const ts = require('typescript');
  const Redirect = () => {};
  for (const route of ['sops', 'todo']) {
    const source = fs.readFileSync(path.join(root, 'app', route + '.tsx'), 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
    } }).outputText;
    const exports = {};
    new Function('exports', 'require', code)(exports, name => {
      if (name === 'expo-router') return { Redirect };
      if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }) };
      throw new Error('Unexpected import: ' + name);
    });
    assert.equal(exports.default().type, Redirect);
    assert.equal(exports.default().props.href, '/(tabs)');
  }
});

test('retired evidence stays on device while other queued writes still sync', async () => {
  const pendingEvidence = {
    id: 'sop-1700000000000-abc',
    userId: 'user-1',
    companyId: 'farm-1',
    createdAt: 1700000000000,
    kind: 'callable',
    path: ['companies', 'farm-1'],
    data: {
      action: 'submitEvidence',
      companyId: 'farm-1',
      taskId: 'task-1',
      operationId: 'sop-1700000000000-abc',
    },
    uploadLocalFiles: true,
    uploadPath: 'companies/farm-1/sopAttachments/user-1/sop-1700000000000-abc',
    functionCall: {
      name: 'sopCommand',
      payload: {
        action: 'submitEvidence',
        companyId: 'farm-1',
        taskId: 'task-1',
        operationId: 'sop-1700000000000-abc',
      },
    },
  };
  const serialized = JSON.stringify(createOfflineMutationQueue('user-1', 'farm-1', [pendingEvidence]));
  const parsed = parseOfflineMutationQueue(serialized, 'user-1', 'farm-1');
  assert.ok(parsed);
  assert.equal(parsed.mutations.length, 1);
  assert.equal(parsed.mutations[0].functionCall.name, 'sopCommand');

  const normalWrite = {
    id: 'normal', userId: 'user-1', companyId: 'farm-1', createdAt: 1700000000001,
    kind: 'set', path: ['companies', 'farm-1', 'ponds', 'pond-1'], data: { name: 'Pond' },
  };
  let queue = JSON.stringify(createOfflineMutationQueue('user-1', 'farm-1', [pendingEvidence, normalWrite]));
  const calls = [];
  const workspace = loadModule('app/services/offlineWorkspace.ts', {
    './dailyFeedTransaction': {},
    '@react-native-community/netinfo': { fetch: async () => ({ isConnected: true }) },
    'expo-file-system/legacy': {},
    'react-native': { Platform: { OS: 'android' } },
    'firebase/storage': {},
    'firebase/firestore': {
      doc: (_, ...path) => path.join('/'),
      setDoc: async (path, data) => calls.push({ path, name: data.name }),
    },
    'firebase/functions': {
      getFunctions: () => ({}),
      httpsCallable: (_, name) => async payload => calls.push({ name, payload }),
    },
    '../../config/firebase': { auth: { currentUser: { uid: 'user-1' } } },
    './protectedStorage': {
      readProtectedItem: async () => queue,
      writeProtectedItem: async (_, key, data) => { queue = data; },
      removeProtectedItem: async () => { queue = null; },
    },
  });
  assert.equal(await workspace.flushOfflineMutations('user-1', 'farm-1'), 1);
  assert.equal(await workspace.flushOfflineMutations('user-1', 'farm-1'), 0);
  assert.deepEqual(calls, [{ path: normalWrite.path.join('/'), name: 'Pond' }]);
  assert.deepEqual(JSON.parse(queue).mutations, [pendingEvidence]);
});

test('non-SOP notifications, water reading fields, and stored observation times are preserved', () => {
  const layoutSource = fs.readFileSync(path.join(root, 'app/_layout.tsx'), 'utf8');
  assert.match(layoutSource, /useNotificationChecker\(\)/);

  const sidebarSource = fs.readFileSync(path.join(root, 'app/components/sidebarComponents.tsx'), 'utf8');
  assert.match(sidebarSource, /navigateAndClose\('\/notifications'\)/);

  const waterQualitySource = fs.readFileSync(path.join(root, 'app/(tabs)/water-quality.tsx'), 'utf8');
  assert.match(waterQualitySource, /waterReadingText/);
  assert.match(waterQualitySource, /ammoniaBasis/);
  assert.match(waterQualitySource, /nitriteMgL/);
  assert.match(waterQualitySource, /nitriteBasis/);

  const pondStoreSource = fs.readFileSync(path.join(root, 'app/store/pondStore.ts'), 'utf8');
  assert.match(pondStoreSource, /observedAtByField:\s*\{\s*\.\.\.s\.observedAtByField,\s*\.\.\.record\.observedAtByField\s*\}/);
});
