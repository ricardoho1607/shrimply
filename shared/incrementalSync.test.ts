import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INCREMENTAL_SYNC_MAX_AGE_MS,
  INCREMENTAL_SYNC_OVERLAP_MS,
  areCollectionsEqual,
  areRecordsEqual,
  getIncrementalSyncCursorMs,
  mergeIncrementalCollection,
  mergeIncrementalCollectionWithDiff,
} from './incrementalSync';

test('getIncrementalSyncCursorMs returns overlap-adjusted cursor only for warm recent non-empty caches', () => {
  const now = 1_700_000_000_000;
  const twoHoursAgo = now - 2 * 60 * 60 * 1000;

  assert.equal(
    getIncrementalSyncCursorMs({
      farmCacheStatus: 'ready',
      lastFarmCacheUpdate: twoHoursAgo,
      cachedCount: 12,
      nowMs: now,
    }),
    twoHoursAgo - INCREMENTAL_SYNC_OVERLAP_MS,
  );

  // Cold or missing cache falls back to full sync.
  assert.equal(
    getIncrementalSyncCursorMs({ farmCacheStatus: 'miss', lastFarmCacheUpdate: twoHoursAgo, cachedCount: 12, nowMs: now }),
    null,
  );
  assert.equal(
    getIncrementalSyncCursorMs({ farmCacheStatus: 'ready', lastFarmCacheUpdate: twoHoursAgo, cachedCount: 0, nowMs: now }),
    null,
  );
  assert.equal(
    getIncrementalSyncCursorMs({
      farmCacheStatus: 'ready',
      lastFarmCacheUpdate: now - INCREMENTAL_SYNC_MAX_AGE_MS - 1,
      cachedCount: 12,
      nowMs: now,
    }),
    null,
  );
});

test('mergeIncrementalCollection updates changed records, adds new ones, preserves untouched cached docs, and sorts', () => {
  const existing = [
    { id: 'p1', name: 'Pond 1', order: 1 },
    { id: 'p2', name: 'Pond 2', order: 2 },
  ];
  const incoming = [
    { id: 'p2', name: 'Pond 2 Updated', order: 2 },
    { id: 'p3', name: 'Pond 3', order: 3 },
  ];

  const merged = mergeIncrementalCollection(existing, incoming, (a, b) => a.order - b.order);
  assert.deepEqual(merged, [
    { id: 'p1', name: 'Pond 1', order: 1 },
    { id: 'p2', name: 'Pond 2 Updated', order: 2 },
    { id: 'p3', name: 'Pond 3', order: 3 },
  ]);
});

test('areRecordsEqual and areCollectionsEqual handle timestamps, undefined fields, key order, and unchanged references', () => {
  type CycleLike = {
    id: string;
    cycleName: string;
    createdAt: { seconds: number; nanoseconds: number } | { toMillis: () => number };
    closedAt?: string;
  };
  const cachedCycle: CycleLike = {
    id: 'c1',
    cycleName: 'Cycle 1',
    createdAt: { seconds: 1_760_000_000, nanoseconds: 123_000_000 },
    closedAt: undefined,
  };
  const liveCycle: CycleLike = {
    cycleName: 'Cycle 1',
    id: 'c1',
    createdAt: { toMillis: () => 1_760_000_000_123 },
  };
  assert.equal(areRecordsEqual(cachedCycle, liveCycle), true);
  assert.equal(areCollectionsEqual([cachedCycle], [liveCycle]), true);
  assert.equal(areCollectionsEqual([cachedCycle], [{ ...liveCycle, cycleName: 'Cycle 2' }]), false);
});

test('mergeIncrementalCollectionWithDiff short-circuits empty and unchanged deltas while preserving untouched references', () => {
  const pond1 = { id: 'p1', pondName: 'Pond 1', samplings: [{ id: 's1', mbw: 5.2 }] };
  const pond2 = { id: 'p2', pondName: 'Pond 2', samplings: [{ id: 's2', mbw: 8.1 }] };
  const existing = [pond1, pond2];

  const emptyResult = mergeIncrementalCollectionWithDiff(existing, []);
  assert.equal(emptyResult.changed, false);
  assert.equal(emptyResult.items, existing);

  // Unchanged overlap echo of p2 returns changed:false and same array reference.
  const echoResult = mergeIncrementalCollectionWithDiff(existing, [
    { id: 'p2', pondName: 'Pond 2', samplings: [{ id: 's2', mbw: 8.1 }] },
  ]);
  assert.equal(echoResult.changed, false);
  assert.equal(echoResult.items, existing);

  // Real edit to p2 updates only p2 and preserves exact reference of p1.
  const updatedP2 = { id: 'p2', pondName: 'Pond 2', samplings: [{ id: 's2', mbw: 9.4 }] };
  const editResult = mergeIncrementalCollectionWithDiff(existing, [updatedP2]);
  assert.equal(editResult.changed, true);
  assert.equal(editResult.items.length, 2);
  assert.equal(editResult.items[0], pond1);
  assert.equal(editResult.items[1], updatedP2);

  // Brand-new doc is appended and sorted when sortFn is provided.
  const pond0 = { id: 'p0', pondName: 'Pond 0', samplings: [] };
  const addResult = mergeIncrementalCollectionWithDiff(existing, [pond0], (a, b) => a.id.localeCompare(b.id));
  assert.equal(addResult.changed, true);
  assert.deepEqual(addResult.items.map((p) => p.id), ['p0', 'p1', 'p2']);
  assert.equal(addResult.items[1], pond1);
  assert.equal(addResult.items[2], pond2);
});
