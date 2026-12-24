const assert = require("node:assert/strict");
const test = require("node:test");
const {
  getOperationalCandidates,
  getOperationalNotificationId,
  getOperationalSummaryCounts,
  isLowStock,
} = require("./operationalNotificationsCore");

test("builds the same operational candidates without loading them on every client", () => {
  const candidates = getOperationalCandidates({
    now: new Date("2026-08-28T12:00:00Z"),
    feeds: [{ id: "feed-1", feedName: "Grower", totalStock: 4, reorderLevel: 5 }],
    additives: [
      { id: "add-1", additiveName: "Mineral", totalStock: 0, reorderLevel: 2 },
      { id: "mix-1", inventoryKind: "treatmentMix", totalStock: 0, reorderLevel: 2 },
    ],
    assets: [{
      id: "asset-1",
      assetName: "Pump",
      currentHolder: "user-2",
      transferHistory: [{ to: "Tech", expectedReturn: "2026-08-27T12:00:00Z", returned: false }],
    }],
  });

  assert.deepEqual(candidates.lowStockFeeds.map((item) => item.id), ["feed-1"]);
  assert.deepEqual(candidates.lowStockAdditives.map((item) => item.id), ["add-1"]);
  assert.deepEqual(candidates.overdueAssets.map(({ asset }) => asset.id), ["asset-1"]);
  assert.equal(candidates.overdueAssets[0].transfer.to, "Tech");
  assert.deepEqual(getOperationalSummaryCounts(candidates), {
    lowStockFeedCount: 1,
    lowStockAdditiveCount: 1,
    overdueAssetCount: 1,
  });
});

test("uses stable daily notification ids and defensive stock checks", () => {
  const date = new Date("2026-08-28T23:59:00Z");
  assert.equal(
    getOperationalNotificationId("company-1", "feed_low_stock", "feed-1", date),
    "operational:company-1:feed_low_stock:feed-1:20260828",
  );
  assert.equal(isLowStock({ totalStock: 0, reorderLevel: 5 }), true);
  assert.equal(isLowStock({ totalStock: 0, reorderLevel: 0 }), false);
  assert.equal(isLowStock({ totalStock: 0, reorderLevel: 5, inventoryKind: "treatmentMix" }), false);
});

test("refreshActiveOperationalSummaries queries only active company summaries and skips non-dashboard docs", async () => {
  const { refreshActiveOperationalSummaries } = require("./operationalNotifications");
  const refreshedCompanies = [];
  const queries = [];
  const fakeDb = {
    collectionGroup(name) {
      assert.equal(name, "summaries");
      const state = {};
      return {
        where(field, op, value) { state.where = [field, op, value]; return this; },
        orderBy(field, dir) { state.orderBy = [field, dir]; return this; },
        limit(n) { state.limit = n; return this; },
        startAfter(doc) { state.startAfter = doc; return this; },
        async get() {
          queries.push({ ...state });
          return {
            empty: false,
            docs: [
              { id: "dashboard", ref: { parent: { parent: { id: "active-farm-1" } } } },
              { id: "other", ref: { parent: { parent: { id: "ignored-doc" } } } },
              { id: "dashboard", ref: { parent: { parent: { id: "active-farm-2" } } } },
            ],
          };
        },
      };
    },
    collection(name) {
      if (name === "companies") {
        return {
          doc(companyId) {
            refreshedCompanies.push(companyId);
            return {
              collection() {
                return { async get() { return { docs: [] }; } };
              },
            };
          },
        };
      }
      if (name === "assets" || name === "notifications") {
        const chain = {
          where() { return chain; },
          count() { return { async get() { return { data: () => ({ count: 0 }) }; } }; },
          async get() { return { docs: [], size: 0 }; },
        };
        return chain;
      }
      throw new Error(`Unexpected collection ${name}`);
    },
    doc() {
      return { async set() {} };
    },
  };

  const now = new Date("2026-12-25T04:00:00Z");
  const result = await refreshActiveOperationalSummaries(fakeDb, now);
  assert.equal(result.refreshedCount, 2);
  assert.deepEqual(result.failures, []);
  assert.deepEqual(refreshedCompanies.sort(), ["active-farm-1", "active-farm-2"]);
  assert.equal(queries.length, 1);
  assert.equal(queries[0].where[0], "operationalUpdatedAt");
  assert.equal(queries[0].where[1], ">=");
  assert.equal(now.getTime() - queries[0].where[2].getTime(), 14 * 24 * 60 * 60 * 1000);
});
