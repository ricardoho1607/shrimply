const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('../../scripts/test-module.cjs');
const { getOfflineMutationQueueKey } = require('../../shared/offlineWorkspace.ts');
const { getPendingSyncKey } = require('../../shared/farmCache.ts');

const edit = {
  id: 'edit', userId: 'alice', companyId: 'farm', createdAt: 100,
  kind: 'set', path: ['assets', 'pump'], data: { name: 'Pump' }, merge: true,
};

function setup({ unavailable = false } = {}) {
  const disk = new Map();
  const files = new Set();
  const controls = {};
  const platform = { Platform: { OS: 'android' } };
  const protectedStorage = unavailable ? loadModule('app/services/protectedStorage.ts', {
    '@react-native-async-storage/async-storage': {
      getItem: async key => disk.get(key) ?? null,
      removeItem: async key => disk.delete(key),
      getAllKeys: async () => [...disk.keys()],
    },
    'expo-crypto': {},
    'expo-secure-store': { isAvailableAsync: async () => false },
    'react-native': platform,
  }) : {
    readProtectedItem: async (_, key) => disk.get(key) ?? null,
    writeProtectedItem: async (_, key, value) => {
      if (controls.failWrite) throw new Error('disk full');
      disk.set(key, value);
    },
    removeProtectedItem: async key => {
      if (controls.failRemoval) throw new Error('disk busy');
      disk.delete(key);
    },
  };
  const workspace = loadModule('app/services/offlineWorkspace.ts', {
    './protectedStorage': protectedStorage,
    './dailyFeedTransaction': {},
    '@react-native-community/netinfo': { fetch: async () => ({ isConnected: true }) },
    'react-native': platform,
    '../../config/firebase': { auth: { currentUser: { uid: 'alice' } } },
    'expo-file-system/legacy': {
      documentDirectory: 'file:///app/',
      makeDirectoryAsync: async () => {},
      copyAsync: async ({ to }) => files.add(to),
      deleteAsync: async directory => {
        for (const file of files) if (file.startsWith(directory)) files.delete(file);
      },
    },
    'firebase/storage': {
      ref: (_, path) => path, uploadBytes: async () => {},
      getDownloadURL: async path => 'https://files.test/' + path,
    },
    'firebase/functions': {},
    'firebase/firestore': {
      doc: (_, ...path) => path.join('/'),
      runTransaction: async (_, work) => {
        if (controls.failCommit) throw new Error('remote unavailable');
        await work({
          get: async () => ({ exists: () => true, data: () => ({ companyId: 'farm' }) }),
          update: (_, data) => { controls.saved = data; },
        });
      },
    },
  }, {
    fetch: async file => { assert.ok(files.has(file)); return { blob: async () => ({ type: 'image/jpeg' }) }; },
    console: { error() {} },
  });
  return { workspace, disk, files, controls, protectedStorage };
}

test('a durable save cannot succeed without secure storage', async () => {
  const { workspace } = setup({ unavailable: true });
  await assert.rejects(workspace.saveDurableMutation(edit, { deferFlush: true }), /Secure local storage is unavailable/);
});

test('saving from a signed-out account rejects and leaves pending edits untouched', async () => {
  const { workspace, disk, protectedStorage } = setup({ unavailable: true });
  const key = getOfflineMutationQueueKey('alice', 'farm');
  disk.set(key, 'previous ciphertext');
  await protectedStorage.clearProtectedStorageForUser('alice', true);
  await assert.rejects(workspace.saveDurableMutation(edit, { deferFlush: true }), /Account changed/);
  assert.equal(disk.get(key), 'previous ciphertext');
});

test('a malformed change cannot silently displace a pending edit with the same ID', async () => {
  const { workspace } = setup();
  await workspace.saveDurableMutation(edit, { deferFlush: true });
  await assert.rejects(workspace.saveDurableMutation({ ...edit, data: undefined }, { deferFlush: true }), /Invalid offline change/);
  const [queued] = await workspace.listOfflineMutations('alice', 'farm');
  assert.equal(queued.data.name, 'Pump');
});

test('unavailable secure storage preserves both existing pending queues', async () => {
  const { protectedStorage, disk } = setup({ unavailable: true });
  for (const getKey of [getOfflineMutationQueueKey, getPendingSyncKey]) {
    const key = getKey('alice', 'farm');
    disk.set(key, 'previous ciphertext');
    await assert.rejects(protectedStorage.readProtectedItem('alice', key), /Secure local storage is unavailable/);
    assert.equal(disk.get(key), 'previous ciphertext');
  }
});

test('a rejected serialized write is handled once and the next save succeeds', async () => {
  const { workspace, controls } = setup();
  controls.failWrite = true;
  await assert.rejects(workspace.saveDurableMutation(edit, { deferFlush: true }), /disk full/);
  await new Promise(resolve => setImmediate(resolve));
  controls.failWrite = false;
  await workspace.saveDurableMutation(edit, { deferFlush: true });
  assert.equal((await workspace.listOfflineMutations('alice', 'farm'))[0].id, edit.id);
});

test('asset edits retain files for retries, then replace staged cache paths before cleanup', async () => {
  const { workspace, files, controls } = setup();
  const staged = await workspace.saveDurableMutation({
    ...edit, uploadLocalFiles: true,
    data: { photos: ['file:///picker/a.jpg'], maintenanceHistory: [{ id: 'service', photos: ['file:///picker/b.jpg'] }] },
  }, { deferFlush: true });
  await workspace.persistOfflineCollection('alice', 'farm', 'assets', [{ id: 'pump', ...staged.data, name: 'New name' }]);
  const { useAssetStore } = loadModule('app/store/assetStore.ts', {
    '../services/offlineWorkspace': workspace,
    '../services/notificationService': {},
    './pondStore': {},
    '../../config/firebase': { auth: { currentUser: { uid: 'alice' } } },
    'firebase/storage': {},
    'firebase/firestore': {
      collection() {}, query() {}, where() {}, onSnapshot: () => () => {}, Timestamp: class {},
    },
  }, { console: { log() {} } });
  const release = await useAssetStore.getState().initializeForCompany('farm');
  const current = () => useAssetStore.getState().getAsset('pump');
  assert.equal(current().photos[0], staged.data.photos[0]);
  controls.failCommit = true;
  await assert.rejects(workspace.flushOfflineMutations('alice', 'farm'), /remote unavailable/);
  assert.equal(files.size, 2);
  controls.failCommit = false;
  controls.failRemoval = true;
  await assert.rejects(workspace.flushOfflineMutations('alice', 'farm'), /disk busy/);
  assert.equal(files.size, 2);
  controls.failRemoval = false;
  assert.equal(await workspace.flushOfflineMutations('alice', 'farm'), 1);
  assert.equal(files.size, 0);
  const [cached] = await workspace.loadOfflineCollection('alice', 'farm', 'assets');
  assert.equal(cached.name, 'New name');
  assert.match(cached.photos[0], /^https:/);
  assert.equal(cached.photos[0], controls.saved.photos[0]);
  assert.equal(cached.maintenanceHistory[0].photos[0], controls.saved.maintenanceHistory[0].photos[0]);
  assert.equal(current().photos[0], cached.photos[0]);
  assert.equal(current().maintenanceHistory[0].photos[0], cached.maintenanceHistory[0].photos[0]);
  release();
});
