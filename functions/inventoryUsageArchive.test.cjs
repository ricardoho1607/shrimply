"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  partitionUsageHistoryForArchive,
  shouldConsiderUsageArchive,
  mergeArchiveBucket,
  archiveOldInventoryUsage,
} = require("./inventoryUsageArchive");

const makeEntries = (count, startDateIso, prefix = "u") => {
  const startMs = Date.parse(`${startDateIso}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(startMs + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return {
      id: `${prefix}-${i}`,
      date,
      quantity: 10,
      unitPrice: 2,
      totalCost: 20,
      pondId: `pond-${i % 5}`,
    };
  });
};

test("shouldConsiderUsageArchive returns false below threshold or when all entries are recent", () => {
  const now = new Date("2026-12-25T00:00:00Z");
  assert.equal(shouldConsiderUsageArchive({ usageHistory: makeEntries(50, "2025-01-01") }, now), false);
  assert.equal(shouldConsiderUsageArchive({ usageHistory: makeEntries(260, "2026-08-01") }, now), false);
  assert.equal(shouldConsiderUsageArchive({ usageHistory: makeEntries(260, "2025-01-01") }, now), true);
});

test("partitionUsageHistoryForArchive keeps last 180 days and at least 100 recent entries, grouping older entries by YYYY-MM", () => {
  const now = new Date("2026-12-25T00:00:00Z");
  const oldEntries = makeEntries(180, "2025-01-01", "old");
  const recentEntries = makeEntries(120, "2026-08-20", "new");
  const plan = partitionUsageHistoryForArchive([...oldEntries, ...recentEntries], now);

  assert.equal(plan.shouldArchive, true);
  assert.equal(plan.retained.length, 120);
  assert.equal(plan.archivedCount, 180);
  assert.ok(plan.buckets.has("2025-01"));
  assert.ok(plan.buckets.has("2025-06"));
  assert.equal(plan.retained.every((e) => e.id.startsWith("new-")), true);
});

test("partitionUsageHistoryForArchive always retains at least 100 entries even when all entries are old", () => {
  const now = new Date("2026-12-25T00:00:00Z");
  const allOld = makeEntries(260, "2024-01-01", "old");
  const plan = partitionUsageHistoryForArchive(allOld, now);

  assert.equal(plan.shouldArchive, true);
  assert.equal(plan.retained.length, 100);
  assert.equal(plan.archivedCount, 160);
});

test("mergeArchiveBucket deduplicates retries by entry id without double-counting totals", () => {
  const first = makeEntries(3, "2025-01-01", "u");
  const retry = [...first, { id: "u-3", date: "2025-01-04", quantity: 5, unitPrice: 3, totalCost: 15 }];
  const merged = mergeArchiveBucket(first, retry);

  assert.equal(merged.entries.length, 4);
  assert.equal(merged.addedCount, 1);
  assert.equal(merged.addedQty, 5);
  assert.equal(merged.addedCost, 15);
});

test("archiveOldInventoryUsage writes monthly subcollection docs and updates parent summary atomically without touching stockInHistory", async () => {
  const now = new Date("2026-12-25T00:00:00Z");
  const oldEntries = makeEntries(160, "2025-01-01", "old");
  const recentEntries = makeEntries(120, "2026-08-20", "new");
  const docs = new Map([
    [
      "companies/farm/feeds/feed-1",
      {
        feedName: "Grower 1",
        totalStock: 500,
        totalCost: 1000,
        stockInHistory: [{ id: "s1", date: "2025-01-01", quantity: 1000, price: 2 }],
        usageHistory: [...oldEntries, ...recentEntries],
      },
    ],
  ]);

  const makeRef = (path) => ({
    path,
    collection: (sub) => ({
      doc: (id) => makeRef(`${path}/${sub}/${id}`),
    }),
  });

  const fakeDb = {
    collection: (name) => ({
      doc: (id) => makeRef(`${name}/${id}`),
    }),
    async runTransaction(fn) {
      const tx = {
        async get(ref) {
          const data = docs.get(ref.path);
          return { exists: data !== undefined, data: () => data };
        },
        set(ref, data, opts) {
          docs.set(ref.path, opts?.merge ? { ...(docs.get(ref.path) || {}), ...data } : data);
        },
        update(ref, patch) {
          docs.set(ref.path, { ...(docs.get(ref.path) || {}), ...patch });
        },
      };
      return fn(tx);
    },
  };

  const result = await archiveOldInventoryUsage(fakeDb, "farm", "feeds", "feed-1", now);
  assert.equal(result.archived, true);
  assert.equal(result.archivedCount, 160);
  assert.equal(result.addedCount, 160);

  const parent = docs.get("companies/farm/feeds/feed-1");
  assert.equal(parent.usageHistory.length, 120);
  assert.equal(parent.stockInHistory.length, 1);
  assert.equal(parent.totalStock, 500);
  assert.equal(parent.totalCost, 1000);
  assert.equal(parent.archivedUsageCount, 160);
  assert.equal(parent.archivedUsageTotalQty, 1600);
  assert.equal(parent.archivedUsageTotalCost, 3200);
  assert.ok(parent.archivedUsageMonths.includes("2025-01"));
  assert.equal(docs.get("companies/farm/feeds/feed-1/usageArchive/2025-01").count, 31);

  // Second call is a no-op once trimmed below retention boundary.
  const second = await archiveOldInventoryUsage(fakeDb, "farm", "feeds", "feed-1", now);
  assert.equal(second.archived, false);
});
