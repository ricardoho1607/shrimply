import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INCREMENTAL_SYNC_MAX_AGE_MS,
  INCREMENTAL_SYNC_OVERLAP_MS,
  getIncrementalSyncCursorMs,
  mergeIncrementalCollection,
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
