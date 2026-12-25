const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const storeSource = ts.createSourceFile(
  'feedAdditiveStore.ts',
  fs.readFileSync(path.join(__dirname, 'feedAdditiveStore.ts'), 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);

function loadGetRecentTransactions(state) {
  let initializer;
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(storeSource) === 'getRecentTransactions') {
      initializer = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(storeSource);
  assert.ok(initializer, 'getRecentTransactions must exist in feedAdditiveStore.ts');
  const compiled = ts.transpileModule(`return (${initializer.getText(storeSource)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return new Function('get', compiled)(() => state);
}

function referenceGetRecentTransactions(state, limit = 10, options = {}) {
  const { feeds = [], additives = [] } = state;
  const includeVoided = Boolean(options && options.includeVoided);
  if (typeof limit !== 'number' || Number.isNaN(limit) || limit <= 0) return [];
  const txs = [];

  feeds.forEach((f) => {
    (f.stockInHistory || []).forEach((h) => {
      if (!h.voided || includeVoided) {
        txs.push({
          id: h.id,
          type: 'Stock In',
          item: f.feedName,
          category: 'Feed',
          date: h.date,
          quantity: h.quantity,
          price: h.price,
          total: h.quantity * h.price,
          createdAt: h.createdAt,
          voided: Boolean(h.voided),
          voidedAt: h.voidedAt,
          voidedBy: h.voidedBy,
        });
      }
    });
    (f.usageHistory || []).forEach((h) => {
      txs.push({
        id: h.id,
        type: 'Usage',
        item: f.feedName,
        category: 'Feed',
        date: h.date,
        quantity: h.quantity,
        pondId: h.pondId,
        createdAt: h.createdAt,
      });
    });
  });

  additives.filter((item) => item.inventoryKind !== 'treatmentMix').forEach((a) => {
    (a.stockInHistory || []).forEach((h) => {
      if (!h.voided || includeVoided) {
        txs.push({
          id: h.id,
          type: 'Stock In',
          item: a.additiveName,
          category: 'Additive',
          date: h.date,
          quantity: h.quantity,
          price: h.price,
          total: h.quantity * h.price,
          createdAt: h.createdAt,
          voided: Boolean(h.voided),
          voidedAt: h.voidedAt,
          voidedBy: h.voidedBy,
        });
      }
    });
    (a.usageHistory || []).forEach((h) => {
      txs.push({
        id: h.id,
        type: 'Usage',
        item: a.additiveName,
        category: 'Additive',
        date: h.date,
        quantity: h.quantity,
        pondId: h.pondId,
        createdAt: h.createdAt,
      });
    });
  });

  return txs
    .sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() || new Date(a.date).getTime();
      const timeB = b.createdAt?.toMillis?.() || new Date(b.date).getTime();
      return timeB - timeA;
    })
    .slice(0, Number.isFinite(limit) ? Math.floor(limit) : txs.length);
}

function makeRichInventoryState() {
  const sameDay = '2026-06-10';
  const sameIso = '2026-06-12T08:30:00.000Z';
  const sameMillis = Date.parse(sameIso);
  const ts = (ms) => ({ toMillis: () => ms });
  const serialized = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: 0 });

  return {
    feeds: [
      {
        id: 'feed-1',
        feedName: 'Starter 1',
        stockInHistory: [
          { id: 'f1-si-1', date: sameDay, quantity: 100, price: 18000, createdAt: serialized(Date.parse(sameDay)) },
          { id: 'f1-si-void', date: '2026-06-15', quantity: 50, price: 18500, createdAt: ts(Date.parse('2026-06-15T10:00:00Z')), voided: true, voidedAt: '2026-06-15T11:00:00Z', voidedBy: 'owner' },
          { id: 'f1-si-tie-a', date: sameIso, quantity: 200, price: 19000, createdAt: ts(sameMillis) },
          { id: 'f1-si-date-obj', date: new Date('2026-06-11T12:00:00.000Z'), quantity: 75, price: 17500, createdAt: { toMillis: () => 0 } },
          { id: 'f1-si-null-date', date: null, quantity: 10, price: 10000, createdAt: null },
        ],
        usageHistory: [
          { id: 'f1-u-tie-b', date: '2026-06-01', quantity: 25, pondId: 'pond-1', createdAt: ts(sameMillis) },
          { id: 'f1-u-transfer', date: '2026-06-14', quantity: 40, pondId: undefined, source: 'feedMixProduction', createdAt: serialized(Date.parse('2026-06-14')) },
          { id: 'f1-u-same-day-1', date: sameDay, quantity: 15, pondId: 'pond-2', createdAt: serialized(Date.parse(sameDay) + 120000) },
        ],
      },
      {
        id: 'feed-2',
        feedName: 'Grower 2',
        stockInHistory: [
          { id: 'f2-si-newest', date: '2026-06-16', quantity: 500, price: 20000, createdAt: ts(Date.parse('2026-06-16T01:00:00Z')) },
          { id: 'f2-si-same-day-2', date: sameDay, quantity: 80, price: 20000, createdAt: serialized(Date.parse(sameDay) + 60000) },
        ],
        usageHistory: [
          { id: 'f2-u-old', date: '2026-05-01', quantity: 12, pondId: 'pond-3', createdAt: serialized(Date.parse('2026-05-01')) },
        ],
      },
    ],
    additives: [
      {
        id: 'add-1',
        additiveName: 'Probiotic A',
        inventoryKind: 'additive',
        stockInHistory: [
          { id: 'a1-si-tie-c', date: sameIso, quantity: 10, price: 50000, createdAt: serialized(sameMillis) },
          { id: 'a1-si-void', date: '2026-06-16', quantity: 5, price: 50000, createdAt: ts(Date.parse('2026-06-16T02:00:00Z')), voided: true, voidedAt: '2026-06-16T03:00:00Z', voidedBy: 'tech' },
        ],
        usageHistory: [
          { id: 'a1-u-tie-d', date: sameDay, quantity: 2, pondId: 'pond-1', createdAt: serialized(Date.parse(sameDay)) },
        ],
      },
      {
        id: 'mix-1',
        additiveName: 'Hidden Treatment Mix',
        inventoryKind: 'treatmentMix',
        stockInHistory: [
          { id: 'mix-si-1', date: '2026-06-20', quantity: 100, price: 1000, createdAt: ts(Date.parse('2026-06-20T00:00:00Z')) },
        ],
        usageHistory: [
          { id: 'mix-u-1', date: '2026-06-21', quantity: 10, pondId: 'pond-1', createdAt: ts(Date.parse('2026-06-21T00:00:00Z')) },
        ],
      },
    ],
  };
}

test('getRecentTransactions preserves exact deep-equal parity across ties, timestamp shapes, voided flags, and edge limits', () => {
  const state = makeRichInventoryState();
  const getRecent = loadGetRecentTransactions(state);

  for (const includeVoided of [false, true]) {
    for (const limit of [0, -3, Number.NaN, 1, 2, 4, 10, 50, Infinity]) {
      const actual = getRecent(limit, { includeVoided });
      const expected = referenceGetRecentTransactions(state, limit, { includeVoided });
      assert.deepEqual(
        actual,
        expected,
        `Mismatch for includeVoided=${includeVoided}, limit=${String(limit)}`,
      );
    }
  }
});

test('getRecentTransactions preserves exact parity on large limit (>64 heap path) with heavy ties', () => {
  const baseMs = Date.UTC(2026, 4, 1);
  const feeds = Array.from({ length: 5 }, (_, f) => ({
    id: `feed-${f}`,
    feedName: `Feed ${f}`,
    stockInHistory: Array.from({ length: 30 }, (_, i) => ({
      id: `si-${f}-${i}`,
      date: new Date(baseMs + (i % 10) * 86400_000).toISOString().slice(0, 10),
      quantity: 10 + i,
      price: 15000,
      createdAt: { seconds: Math.floor((baseMs + i * 1000) / 1000), nanoseconds: 0 },
    })),
    usageHistory: Array.from({ length: 40 }, (_, i) => ({
      id: `u-${f}-${i}`,
      date: new Date(baseMs + (i % 12) * 86400_000).toISOString().slice(0, 10),
      quantity: 5 + (i % 7),
      pondId: `pond-${(i % 4) + 1}`,
      createdAt: i % 5 === 0
        ? { toMillis: () => baseMs + (i % 12) * 86400_000 + 500 }
        : { seconds: Math.floor(baseMs / 1000), nanoseconds: 0 },
    })),
  }));
  const state = { feeds, additives: [] };
  const getRecent = loadGetRecentTransactions(state);

  for (const limit of [1, 10, 64, 65, 80, 150, 500]) {
    assert.deepEqual(
      getRecent(limit),
      referenceGetRecentTransactions(state, limit),
      `Mismatch for limit=${limit}`,
    );
  }
});

test('getRecentTransactions handles invalid/missing dates and partial data without dropping valid rows', () => {
  const state = {
    feeds: [
      {
        id: 'feed-bad',
        feedName: 'Partial Feed',
        stockInHistory: [
          { id: 'bad-1', date: '', quantity: 1, price: 100, createdAt: null },
          { id: 'bad-2', date: 'not-a-date', quantity: 2, price: 100, createdAt: { seconds: 10, nanoseconds: 0 } },
          { id: 'bad-3', date: undefined, quantity: 3, price: 100, createdAt: undefined },
          { id: 'bad-4', date: new Date('invalid'), quantity: 4, price: 100, createdAt: { toMillis: () => Number.NaN } },
          { id: 'valid-older', date: '2026-01-01', quantity: 5, price: 100, createdAt: null },
          { id: 'valid-newer', date: '2026-06-01', quantity: 6, price: 100, createdAt: null },
        ],
      },
      {
        id: 'feed-empty',
        feedName: 'Reconnecting Feed',
      },
    ],
    additives: [],
  };

  const getRecent = loadGetRecentTransactions(state);
  const top2 = getRecent(2);
  assert.deepEqual(top2.map((tx) => tx.id), ['valid-newer', 'valid-older']);

  const all = getRecent(10);
  assert.deepEqual(
    all.map((tx) => tx.id),
    ['valid-newer', 'valid-older', 'bad-1', 'bad-2', 'bad-3', 'bad-4'],
  );
});

test('getRecentTransactions keeps date parsing, toMillis calls, and object materialization bounded to O(N) / top-K', () => {
  const baseMs = Date.UTC(2026, 4, 1);
  const distinctDays = 30;
  let materializedStockIns = 0;

  const feeds = Array.from({ length: 10 }, (_, f) => {
    const stockInHistory = Array.from({ length: 200 }, (_, i) => {
      // Newest dates appear first so after the first 10 rows, subsequent older rows must not materialize tx objects.
      const dayOffset = distinctDays - 1 - Math.floor((i * distinctDays) / 200);
      const entry = {
        id: `si-${f}-${i}`,
        date: new Date(baseMs + dayOffset * 86400_000).toISOString().slice(0, 10),
        quantity: 10,
        createdAt: { seconds: Math.floor(baseMs / 1000), nanoseconds: 0 },
      };
      Object.defineProperty(entry, 'price', {
        enumerable: true,
        get() {
          materializedStockIns += 1;
          return 18000;
        },
      });
      return entry;
    });
    return {
      id: `feed-${f}`,
      feedName: `Feed ${f}`,
      stockInHistory,
      usageHistory: [],
    };
  });

  const RealDate = global.Date;
  let dateConstructorCalls = 0;
  function CountingDate(...args) {
    dateConstructorCalls += 1;
    return new RealDate(...args);
  }
  CountingDate.now = RealDate.now;
  CountingDate.parse = RealDate.parse;
  CountingDate.UTC = RealDate.UTC;
  CountingDate.prototype = RealDate.prototype;

  global.Date = CountingDate;
  let result;
  try {
    const getRecent = loadGetRecentTransactions({ feeds, additives: [] });
    result = getRecent(10);
  } finally {
    global.Date = RealDate;
  }

  assert.equal(result.length, 10);
  // Original full-array flatten + sort parsed dates >20,000 times and materialized all 2,000 stock-in rows.
  assert.ok(
    dateConstructorCalls <= distinctDays + 5,
    `Expected <= ${distinctDays + 5} Date parses for ${distinctDays} distinct dates, got ${dateConstructorCalls}`,
  );
  assert.ok(
    materializedStockIns <= 50,
    `Expected bounded stock-in tx materializations (<= 50), got ${materializedStockIns}`,
  );

  // Also verify Firestore Timestamp .toMillis() is evaluated at most once per row (O(N), not O(N log N)).
  let toMillisCalls = 0;
  const tsFeeds = [{
    id: 'feed-ts',
    feedName: 'Timestamp Feed',
    stockInHistory: [],
    usageHistory: Array.from({ length: 1000 }, (_, i) => ({
      id: `u-ts-${i}`,
      date: '2026-05-01',
      quantity: 15,
      pondId: 'pond-1',
      createdAt: {
        toMillis() {
          toMillisCalls += 1;
          return baseMs + ((i * 7919) % 1000) * 1000;
        },
      },
    })),
  }];
  const tsResult = loadGetRecentTransactions({ feeds: tsFeeds, additives: [] })(10);
  assert.equal(tsResult.length, 10);
  assert.ok(
    toMillisCalls <= 1000,
    `Expected <= 1000 toMillis() calls for 1000 rows, got ${toMillisCalls}`,
  );
});
