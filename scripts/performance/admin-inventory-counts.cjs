// Run from the repository root with Node. Pass --baseline on the old adapter.
// Synthetic gzip JSON over a shared 2 Mbps link with 100 ms RTT per request.
// This models payload and latency, not Firestore wire bytes, caching or billing.
const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const { createHash } = require('node:crypto');
const { setTimeout: sleep } = require('node:timers/promises');
const { gzipSync, gunzipSync } = require('node:zlib');
const { loadModule } = require('../test-module.cjs');
const companyCounts = require('../../web/src/lib/admin/companyCounts.ts');

const baseline = process.argv.includes('--baseline');
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const date = i => new Date(Date.UTC(2025, 0, i + 1)).toISOString();
// Keep overview timestamps identical so the entire result can be compared across runs.
class FixtureDate extends Date {
  constructor(...args) {
    super(...(args.length ? args : ['2026-01-01']));
  }
  static now() {
    return Date.UTC(2026, 0, 1);
  }
}
const inventory = /\/(feeds|additives)$/;

function fixture(farms, items, usages) {
  const data = new Map();
  const set = (path, rows) => {
    const json = JSON.stringify(rows);
    data.set(path, { bytes: Buffer.byteLength(json), body: gzipSync(json), count: rows.length });
  };
  set(
    'users',
    series(farms, i => ({ id: 'user' + i, role: 'owner', companyId: 'farm' + i, name: 'Owner ' + i })),
  );
  set(
    'companies',
    series(farms, i => ({ id: 'farm' + i, ownerId: 'user' + i, companyName: 'Farm ' + i })),
  );
  set('marketplace_listings', []);
  set('joinRequests', []);
  const ai = [{ id: '2025-01', functions: { assistant: 2 } }];
  set(
    'aiUsage',
    series(farms, () => ai[0]),
  );
  for (let f = 0; f < farms; f++) {
    const path = 'companies/farm' + f + '/';
    set(
      path + 'ponds',
      series(10, i => ({
        id: 'pond' + i,
        pondName: 'Pond ' + i,
        pondArea: 100,
        status: 'active',
        samplings: series(120, j => ({
          date: date(j),
          mbw: 9 + ((j + f * 7 + i * 3) % 120) / 10,
          fcr: 1.4,
          ph: (765 + ((j * i + f) % 70)) / 100,
          salinity: 15 + ((j * f + i) % 12),
          temperature: 28 + ((i + j) % 6),
          id: 's-' + f + '-' + i + '-' + j,
        })),
      })),
    );
    set(
      path + 'physicalPonds',
      series(10, i => ({ id: 'pond' + i, name: 'Pond ' + i })),
    );
    set(path + 'cycles', [{ id: 'cycle0', status: 'active' }]);
    set(path + 'aiUsage', ai);
    for (const kind of ['feeds', 'additives']) {
      set(
        path + kind,
        series(items, i => ({
          id: kind + i,
          companyId: 'farm' + f,
          itemName: kind + i,
          category: kind,
          unit: 'kg',
          stockInHistory: [],
          usageHistory: series(usages, j => ({
            id: 'use-' + f + '-' + i + '-' + j,
            date: date(j).slice(0, 10),
            quantity: (7 + ((j * i) % 19)) / 3,
            unitPrice: 5,
            totalCost: (5 * (7 + ((j * i) % 19))) / 3,
            source: 'manual',
            pondId: 'pond' + (j % 10),
            cycleId: 'cycle0',
            createdAt: date(j),
          })),
          totalStock: 12,
          totalCost: 60,
          lastUpdated: date(usages),
          createdAt: date(0),
        })),
      );
    }
  }
  return data;
}

async function measure(data, method, drop = false) {
  let end = 0,
    bytes = 0,
    compressed = 0,
    reads = 0,
    counts = 0;
  async function send({ body, bytes: size }) {
    await sleep(100);
    bytes += size;
    compressed += body.length;
    end = Math.max(end, performance.now()) + body.length / 250;
    await sleep(Math.max(0, end - performance.now()));
    return JSON.parse(gunzipSync(body));
  }
  const firestore = {
    collection: (_, ...parts) => parts.join('/'),
    collectionGroup: (_, name) => name,
    waitForPendingWrites: async () => {},
    getDocs: async path => {
      if (inventory.test(path)) reads++;
      const docs = (await send(data.get(path))).map(row => ({ id: row.id, data: () => row }));
      return { docs, size: docs.length, forEach: fn => docs.forEach(fn), metadata: { fromCache: false } };
    },
    getCountFromServer: async path => {
      assert.match(path, inventory);
      counts++;
      if (drop) {
        await sleep(100);
        throw Error('link dropped');
      }
      const json = JSON.stringify({ count: data.get(path).count });
      const result = await send({ body: gzipSync(json), bytes: Buffer.byteLength(json) });
      return { data: () => result };
    },
  };
  const adapter = loadModule(
    'web/src/lib/admin/firestoreAdminAdapter.ts',
    {
      '@/lib/admin/companyCounts': companyCounts,
      '@/lib/firebase': {},
      'firebase/firestore': firestore,
    },
    { Date: FixtureDate },
  );
  const start = performance.now();
  const result = await adapter[method]();
  const ms = Math.round(performance.now() - start);
  const farms = result.companies ?? result;
  assert.equal(farms.length, data.get('companies').count);
  assert.equal(counts, baseline ? 0 : farms.length * 2);
  assert.equal(reads, baseline || drop ? farms.length * 2 : 0);
  for (const farm of farms) {
    assert.equal(farm.feedItemCount, data.get('companies/' + farm.id + '/feeds').count);
    assert.equal(farm.additiveItemCount, data.get('companies/' + farm.id + '/additives').count);
  }
  const output = JSON.stringify(result);
  const digest = createHash('sha256').update(output).digest('hex').slice(0, 16);
  console.log(method, baseline ? 'baseline' : drop ? 'drop' : 'count', {
    ms,
    bytes,
    compressed,
    reads,
    counts,
    digest,
  });
  return output;
}

(async () => {
  for (const [items, usages] of [
    [2, 3],
    [20, 500],
  ]) {
    console.log({ farms: 5, items, usages });
    const data = fixture(5, items, usages);
    for (const method of ['getFirestoreDetailedFarms', 'getFirestoreOverviewMetrics']) {
      const output = await measure(data, method);
      if (!baseline) assert.equal(await measure(data, method, true), output);
    }
  }
})();
