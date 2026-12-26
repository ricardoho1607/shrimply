// Run with node, or node --jitless for a slower engine proxy. No device or network I/O.
const assert = require('node:assert/strict');
const { loadModule } = require('./test-module.cjs');
const {
  applyOfflineMutationToCollection, createOfflineCollectionSnapshot, createOfflineMutationQueue,
  getOfflineCollectionKey, getOfflineMutationQueueKey,
} = require('../shared/offlineWorkspace.ts');

const disk = new Map();
const workspace = loadModule('app/services/offlineWorkspace.ts', {
  './protectedStorage': { readProtectedItem: async (_, key) => disk.get(key) },
  './dailyFeedTransaction': {}, '@react-native-community/netinfo': {}, 'react-native': {},
  '../../config/firebase': {}, 'expo-file-system/legacy': {}, 'firebase/storage': {},
  'firebase/functions': {}, 'firebase/firestore': {},
});

async function median(run) {
  await run();
  await run();
  const samples = [];
  for (let i = 0; i < 9; i++) {
    const start = performance.now();
    await run();
    samples.push(performance.now() - start);
  }
  return samples.sort((a, b) => a - b)[4].toFixed(3);
}

async function main() {
  const path = ['companies', 'c', 'expenses'];
  const scope = 'finance-expenses';
  for (const [rows, edits] of [[100, 5], [1000, 50], [10000, 500], [30000, 1], [30000, 500]]) {
    const records = Array.from({ length: rows }, (_, i) => ({
      id: 'r' + i, amount: i, category: 'feed', pondId: 'p' + i % 30, date: '2026-12-24',
    }));
    const mutations = Array.from({ length: edits }, (_, i) => ({
      id: 'm' + i, userId: 'u', companyId: 'c', createdAt: i + 1,
      path: [...path, 'r' + (rows - 1 - i)], kind: 'set', merge: true, data: { amount: i },
    }));
    disk.set(getOfflineMutationQueueKey('u', 'c'), JSON.stringify(createOfflineMutationQueue('u', 'c', mutations)));
    disk.set(getOfflineCollectionKey('u', 'c', scope), JSON.stringify(createOfflineCollectionSnapshot('u', 'c', scope, records)));
    const overlay = () => workspace.overlayOfflineMutations(records, 'u', 'c', path);
    const load = () => workspace.loadOfflineCollectionWithMutations('u', 'c', scope, path);
    const expected = mutations.reduce(applyOfflineMutationToCollection, records);
    assert.deepEqual(await overlay(), expected);
    assert.deepEqual(await load(), expected);
    console.log({ rows, edits, overlayMs: await median(overlay), cacheMs: await median(load) });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
