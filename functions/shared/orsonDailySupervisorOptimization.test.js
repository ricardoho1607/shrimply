'use strict';

process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  nextDeliverySlot,
  ensureFarmSchedule,
  runScheduledDailySupervisor,
} = require('../orsonDailySchedule');
const {
  resolveCompanyTimeZone,
  getNotificationDocId,
  createNotificationIfAbsent,
  buildNotificationManifest,
  deliverCompanyDailyNotifications,
} = require('../orsonDailyDelivery');
const { __test: orsonTest } = require('../orson');

function createInstrumentedFirestore(initialDocs = {}, options = {}) {
  const store = new Map();
  for (const [k, v] of Object.entries(initialDocs)) {
    store.set(k, structuredClone(v));
  }

  const stats = {
    rpcCalls: 0,
    docReads: 0,
    docWrites: 0,
    transactions: 0,
    batchCommits: 0,
    getAllCalls: 0,
    createCalls: 0,
    diseaseReportQueries: 0,
    diseaseReportReads: 0,
  };

  const supportsGetAll = options.supportsGetAll !== false;
  const supportsCreate = options.supportsCreate !== false;
  const supportsBatch = options.supportsBatch !== false;
  const supportsBatchCreate = options.supportsBatchCreate !== false;
  const onCreate = options.onCreate || null;
  const onTransactionSet = options.onTransactionSet || null;
  const onQuery = options.onQuery || null;
  const delayMs = options.delayMs || 0;

  const maybeDelay = () => (delayMs > 0 ? new Promise((r) => setTimeout(r, delayMs)) : Promise.resolve());

  const makeSnap = (docPath) => {
    const exists = store.has(docPath);
    const data = exists ? structuredClone(store.get(docPath)) : undefined;
    const id = docPath.split('/').pop();
    return { id, exists, data: () => data, ref: makeDocRef(docPath) };
  };

  const makeDocRef = (docPath) => {
    const ref = {
      path: docPath,
      id: docPath.split('/').pop(),
      collection: (sub) => makeColRef(`${docPath}/${sub}`),
      get: async () => {
        stats.rpcCalls += 1;
        stats.docReads += 1;
        await maybeDelay();
        return makeSnap(docPath);
      },
      set: async (data, opts = {}) => {
        stats.rpcCalls += 1;
        stats.docWrites += 1;
        await maybeDelay();
        if (opts.merge && store.has(docPath)) {
          store.set(docPath, { ...store.get(docPath), ...structuredClone(data) });
        } else {
          store.set(docPath, structuredClone(data));
        }
      },
      update: async (data) => {
        stats.rpcCalls += 1;
        stats.docWrites += 1;
        await maybeDelay();
        if (!store.has(docPath)) {
          const err = new Error(`NOT_FOUND: ${docPath}`);
          err.code = 5;
          throw err;
        }
        store.set(docPath, { ...store.get(docPath), ...structuredClone(data) });
      },
      delete: async () => {
        stats.rpcCalls += 1;
        stats.docWrites += 1;
        await maybeDelay();
        store.delete(docPath);
      },
    };

    if (supportsCreate) {
      ref.create = async (data) => {
        stats.rpcCalls += 1;
        stats.createCalls += 1;
        await maybeDelay();
        if (onCreate) {
          await onCreate(docPath, data, store);
        }
        if (store.has(docPath)) {
          const err = new Error(`ALREADY_EXISTS: ${docPath}`);
          err.code = 6;
          throw err;
        }
        stats.docWrites += 1;
        store.set(docPath, structuredClone(data));
      };
    }

    return ref;
  };

  const makeColRef = (colPath, filters = [], orders = [], lim = null, startAfterVal = null) => ({
    path: colPath,
    doc: (id) => makeDocRef(`${colPath}/${id}`),
    where: (field, op, value) => makeColRef(colPath, [...filters, { field, op, value }], orders, lim, startAfterVal),
    orderBy: (field, direction = 'asc') => makeColRef(colPath, filters, [...orders, { field, direction }], lim, startAfterVal),
    select: () => makeColRef(colPath, filters, orders, lim, startAfterVal),
    limit: (n) => makeColRef(colPath, filters, orders, n, startAfterVal),
    startAfter: (val) => makeColRef(colPath, filters, orders, lim, val),
    get: async () => {
      stats.rpcCalls += 1;
      if (colPath === 'diseaseReports') stats.diseaseReportQueries += 1;
      await maybeDelay();
      if (onQuery) {
        await onQuery(colPath, filters);
      }
      const prefix = `${colPath}/`;
      let docs = [];
      for (const [k, v] of store.entries()) {
        if (!k.startsWith(prefix) || k.slice(prefix.length).includes('/')) continue;
        const id = k.slice(prefix.length);
        let ok = true;
        for (const f of filters) {
          const fv = (f.field === '__name__' || typeof f.field !== 'string') ? id : v?.[f.field];
          if (f.op === '==') {
            if (fv !== f.value) ok = false;
          } else if (f.op === '<=') {
            if (fv == null || !(fv <= f.value)) ok = false;
          } else if (f.op === '>=') {
            const cmpVal = typeof f.value?.toMillis === 'function' ? f.value.toMillis() : f.value;
            const docVal = typeof fv === 'string' ? Date.parse(fv) : fv;
            if (docVal == null || !(docVal >= cmpVal)) ok = false;
          }
        }
        if (ok) docs.push({ ...makeSnap(k), _data: v });
      }
      docs.sort((a, b) => {
        for (const { field, direction } of orders) {
          const av = (field === '__name__' || typeof field !== 'string') ? a.id : a._data?.[field];
          const bv = (field === '__name__' || typeof field !== 'string') ? b.id : b._data?.[field];
          const cmp = av === bv ? 0 : (av == null ? -1 : bv == null ? 1 : av < bv ? -1 : 1);
          if (cmp) return direction === 'desc' ? -cmp : cmp;
        }
        return a.id.localeCompare(b.id);
      });
      const cursorId = typeof startAfterVal === 'string' ? startAfterVal : startAfterVal?.id;
      if (cursorId) {
        const idx = docs.findIndex((d) => d.id === cursorId);
        if (idx >= 0) docs = docs.slice(idx + 1);
      }
      if (lim !== null) docs = docs.slice(0, lim);
      const cleanDocs = docs.map(({ _data, ...doc }) => doc);
      stats.docReads += cleanDocs.length;
      if (colPath === 'diseaseReports') stats.diseaseReportReads += cleanDocs.length;
      return { docs: cleanDocs, size: cleanDocs.length, empty: cleanDocs.length === 0 };
    },
  });

  const db = {
    stats,
    store,
    collection: (name) => makeColRef(name),
    doc: (docPath) => makeDocRef(docPath),
    runTransaction: async (fn) => {
      stats.transactions += 1;
      const pending = [];
      const tx = {
        get: async (ref) => {
          stats.rpcCalls += 1;
          stats.docReads += 1;
          await maybeDelay();
          return makeSnap(ref.path);
        },
        set: (ref, data, opts = {}) => {
          if (onTransactionSet) onTransactionSet(ref.path, data);
          pending.push({ type: 'set', path: ref.path, data: structuredClone(data), merge: Boolean(opts.merge) });
        },
        update: (ref, data) => {
          pending.push({ type: 'update', path: ref.path, data: structuredClone(data) });
        },
      };
      const result = await fn(tx);
      if (pending.length) {
        stats.rpcCalls += 1;
        stats.docWrites += pending.length;
        await maybeDelay();
        for (const op of pending) {
          if (op.type === 'update' || op.merge) {
            store.set(op.path, { ...(store.get(op.path) || {}), ...op.data });
          } else {
            store.set(op.path, op.data);
          }
        }
      }
      return result;
    },
  };

  if (supportsGetAll) {
    db.getAll = async (...refs) => {
      stats.rpcCalls += 1;
      stats.getAllCalls += 1;
      stats.docReads += refs.length;
      await maybeDelay();
      return refs.map((r) => makeSnap(r.path));
    };
  }

  if (supportsBatch) {
    db.batch = () => {
      const ops = [];
      const batch = {
        set: (ref, data, opts = {}) => {
          ops.push({ type: 'set', path: ref.path, data: structuredClone(data), merge: Boolean(opts.merge) });
        },
        update: (ref, data) => {
          ops.push({ type: 'update', path: ref.path, data: structuredClone(data) });
        },
        commit: async () => {
          if (!ops.length) return;
          stats.rpcCalls += 1;
          stats.batchCommits += 1;
          await maybeDelay();
          for (const op of ops) {
            if (op.type === 'create' && store.has(op.path)) {
              const err = new Error(`ALREADY_EXISTS: ${op.path}`);
              err.code = 6;
              throw err;
            }
          }
          stats.docWrites += ops.length;
          for (const op of ops) {
            if (op.type === 'update' || op.merge) {
              store.set(op.path, { ...(store.get(op.path) || {}), ...op.data });
            } else {
              store.set(op.path, op.data);
            }
          }
        },
      };
      if (supportsBatchCreate) {
        batch.create = (ref, data) => {
          ops.push({ type: 'create', path: ref.path, data: structuredClone(data) });
        };
      }
      return batch;
    };
  }

  return db;
}

function referenceNextDeliverySlot(timeZone, after = new Date()) {
  const { timeZone: zone } = resolveCompanyTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const quarter = 15 * 60000;
  for (let at = Math.floor(after.getTime() / quarter) * quarter + quarter; at <= after.getTime() + 27 * 3600000; at += quarter) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(at)).map((p) => [p.type, p.value]));
    const hour = Number(parts.hour);
    if (parts.minute === '00' && (hour === 6 || hour === 18)) {
      return { nextCheckAt: at, slotHour: hour, timeZone: zone };
    }
  }
  throw new Error(`No daily delivery slot found for ${zone}`);
}

test('nextDeliverySlot matches reference across timezones, quarter-hour offsets, and DST transitions without mutation leakage', () => {
  const zones = [
    'UTC',
    'Asia/Jakarta',
    'Asia/Kolkata',
    'Asia/Kathmandu',
    'America/New_York',
    'America/Los_Angeles',
    'Europe/London',
    'Australia/Melbourne',
    'Pacific/Chatham',
    'Invalid/Not_A_Zone',
  ];
  const timestamps = [
    '2026-03-08T06:45:00.000Z', // US spring forward
    '2026-03-08T07:00:00.000Z',
    '2026-03-08T07:14:59.000Z', // same 15m bucket as 07:00:00
    '2026-04-04T18:00:00.000Z', // Melbourne fall back
    '2026-04-04T19:59:59.000Z',
    '2026-10-03T18:00:00.000Z', // Melbourne spring forward
    '2026-11-01T05:30:00.000Z', // US fall back
    '2026-06-01T23:05:00.000Z', // 06:05 WIB
  ];

  for (const zone of zones) {
    for (const iso of timestamps) {
      const after = new Date(iso);
      const expected = referenceNextDeliverySlot(zone, after);
      const first = nextDeliverySlot(zone, after);
      assert.deepEqual(first, expected, `mismatch for ${zone} at ${iso}`);
      // Mutate returned object to ensure cache returns defensive copies
      first.nextCheckAt = 0;
      first.slotHour = 99;
      const second = nextDeliverySlot(zone, after);
      assert.deepEqual(second, expected, `cache mutation leaked for ${zone} at ${iso}`);
    }
  }
});

test('createNotificationIfAbsent uses atomic create when supported, handles ALREADY_EXISTS idempotently, and falls back to transaction when create is absent', async () => {
  const dbWithCreate = createInstrumentedFirestore({}, { supportsCreate: true });
  const docId = getNotificationDocId('farm-1', 'inventory_forecast:feed:f1:2026-10-02');
  const ref = dbWithCreate.collection('notifications').doc(docId);
  const payload = {
    companyId: 'farm-1',
    type: 'inventory_forecast',
    priority: 'high',
    title: 'Feed low',
    message: 'Restock soon',
    dedupeKey: 'inventory_forecast:feed:f1:2026-10-02',
    data: { itemId: 'f1' },
  };

  const first = await createNotificationIfAbsent(dbWithCreate, ref, payload);
  assert.equal(first, true);
  assert.equal(dbWithCreate.stats.createCalls, 1, 'should use atomic docRef.create()');
  assert.equal(dbWithCreate.stats.transactions, 0, 'should avoid transaction when create() is available');

  const second = await createNotificationIfAbsent(dbWithCreate, ref, payload);
  assert.equal(second, false, 'ALREADY_EXISTS code 6 must return false idempotently');
  assert.equal(dbWithCreate.stats.createCalls, 2);

  // Verify ALREADY_EXISTS string error codes also return false
  const refStringCode = {
    create: async () => {
      const err = new Error('exists');
      err.code = 'ALREADY_EXISTS';
      throw err;
    },
  };
  assert.equal(await createNotificationIfAbsent(dbWithCreate, refStringCode, payload), false);

  // Verify non-ALREADY_EXISTS errors propagate
  const refTransientError = {
    create: async () => {
      const err = new Error('UNAVAILABLE');
      err.code = 14;
      throw err;
    },
  };
  await assert.rejects(() => createNotificationIfAbsent(dbWithCreate, refTransientError, payload), /UNAVAILABLE/);

  // Fallback when mock ref lacks .create()
  const dbWithoutCreate = createInstrumentedFirestore({}, { supportsCreate: false });
  const fallbackRef = dbWithoutCreate.collection('notifications').doc(docId);
  assert.equal(await createNotificationIfAbsent(dbWithoutCreate, fallbackRef, payload), true);
  assert.equal(await createNotificationIfAbsent(dbWithoutCreate, fallbackRef, payload), false);
  assert.equal(dbWithoutCreate.stats.transactions, 2);
});

test('partial notification failure settles in-flight writes cleanly and retry produces identical deterministic IDs without duplicates', async () => {
  const companyId = 'farm-retry';
  const now = new Date('2026-10-01T23:05:00.000Z');
  const dayKey = '2026-10-02';
  let failBriefOnce = true;

  const db = createInstrumentedFirestore(
    {
      [`companies/${companyId}`]: { timeZone: 'Asia/Jakarta' },
    },
    {
      delayMs: 5,
      onCreate: async (docPath, data) => {
        if (docPath.startsWith('notifications/') && data.type === 'orson_daily_brief' && failBriefOnce) {
          failBriefOnce = false;
          const err = new Error('transient dropped write');
          err.code = 14;
          throw err;
        }
      },
    },
  );

  const inventoryForecasts = Array.from({ length: 6 }, (_, i) => ({
    itemId: `feed-${i + 1}`,
    itemName: `Feed ${i + 1}`,
    itemType: 'feed',
    daysLeft: 2,
    currentStock: 20,
    avgDailyUsage: 10,
    unit: 'kg',
  }));
  const readers = {
    getCompanyInventoryForecasts: async () => inventoryForecasts,
    getNearbyActiveDiseaseReports: async () => [],
    getPondRiskSummary: async () => ({ warningFindings: [], watchFindings: [], biosecurityFindings: [] }),
  };

  const companyDoc = await db.doc(`companies/${companyId}`).get();
  const attempt1 = await deliverCompanyDailyNotifications({ db, companyDoc, now, readers });
  assert.equal(attempt1.status, 'failed');
  assert.match(attempt1.error, /transient dropped write/);

  const deliveryAfterFail = db.store.get(`companies/${companyId}/orsonDailyDelivery/${dayKey}`);
  assert.equal(deliveryAfterFail.status, 'failed');
  assert.equal(deliveryAfterFail.manifest.length, 7);

  // Retry resumes frozen manifest, skips already-created notifications via ALREADY_EXISTS, creates only missing ones
  const attempt2 = await deliverCompanyDailyNotifications({
    db,
    companyDoc,
    now: new Date('2026-10-01T23:06:00.000Z'),
    readers,
  });
  assert.equal(attempt2.status, 'completed');
  assert.equal(attempt2.deliveredCount, 7);

  const expectedIds = buildNotificationManifest({
    companyId,
    dayKey,
    inventoryForecasts,
    nearbyDiseaseReports: [],
    riskSummary: { warningFindings: [], watchFindings: [], biosecurityFindings: [] },
  }).map((item) => `notifications/${getNotificationDocId(companyId, item.dedupeKey)}`).sort();

  const actualIds = [...db.store.keys()].filter((k) => k.startsWith('notifications/')).sort();
  assert.deepEqual(actualIds, expectedIds, 'notification doc IDs must match deterministic orson-<sha256> IDs');
});

test('CAS generation fence blocks stale completion and schedule CAS protects concurrent timezone edits', async () => {
  const companyId = 'farm-cas';
  const now = new Date('2026-10-01T23:05:00.000Z');
  const dayKey = '2026-10-02';
  const initialSlot = {
    companyId,
    version: 1,
    nextCheckAt: Date.parse('2026-10-01T23:00:00.000Z'),
    slotHour: 6,
    timeZone: 'Asia/Jakarta',
  };

  // Part A: Generation fence during delivery
  const dbFence = createInstrumentedFirestore({
    [`companies/${companyId}`]: { timeZone: 'Asia/Jakarta' },
  });
  const companyDocFence = await dbFence.doc(`companies/${companyId}`).get();
  const fencedResult = await deliverCompanyDailyNotifications({
    db: dbFence,
    companyDoc: companyDocFence,
    now,
    readers: {
      getCompanyInventoryForecasts: async () => {
        // Simulate another worker recovering the lease and bumping generation mid-flight
        const delivery = dbFence.store.get(`companies/${companyId}/orsonDailyDelivery/${dayKey}`);
        delivery.generation = 2;
        delivery.leaseOwner = 'other-worker';
        return [];
      },
      getNearbyActiveDiseaseReports: async () => [],
      getPondRiskSummary: async () => ({ warningFindings: [], watchFindings: [], biosecurityFindings: [] }),
    },
  });
  assert.equal(fencedResult.status, 'failed');
  assert.match(fencedResult.error, /Generation fenced out/);
  // Generation 2 document must not be overwritten to failed by stale generation 1
  assert.equal(dbFence.store.get(`companies/${companyId}/orsonDailyDelivery/${dayKey}`).status, 'processing');
  assert.equal(dbFence.store.get(`companies/${companyId}/orsonDailyDelivery/${dayKey}`).generation, 2);

  // Part B: Schedule CAS protects concurrent timezone edit
  const dbTz = createInstrumentedFirestore({
    'system/orsonDailySchedule': { version: 1 },
    [`companies/${companyId}`]: { timeZone: 'Asia/Jakarta' },
    [`orsonDailySchedules/${companyId}`]: initialSlot,
  });
  const concurrentSlot = {
    companyId,
    version: 1,
    ...nextDeliverySlot('America/New_York', now),
  };
  await runScheduledDailySupervisor({
    db: dbTz,
    now,
    readers: {
      getCompanyInventoryForecasts: async () => {
        // Simulate concurrent timezone edit updating orsonDailySchedules/{companyId}
        dbTz.store.set(`orsonDailySchedules/${companyId}`, structuredClone(concurrentSlot));
        return [];
      },
      getNearbyActiveDiseaseReports: async () => [],
      getPondRiskSummary: async () => ({ warningFindings: [], watchFindings: [], biosecurityFindings: [] }),
    },
  });
  assert.deepEqual(
    dbTz.store.get(`orsonDailySchedules/${companyId}`),
    concurrentSlot,
    'CAS must preserve concurrent timezone schedule update',
  );
});

test('seedSchedules batches existence checks and never overwrites existing schedules even under concurrent creation race', async () => {
  const now = new Date('2026-06-01T23:05:00.000Z');
  const docs = {};
  for (let i = 1; i <= 60; i++) {
    const cid = `comp-${String(i).padStart(3, '0')}`;
    docs[`companies/${cid}`] = { timeZone: i % 2 === 0 ? 'Asia/Jakarta' : 'UTC' };
  }
  // Pre-existing schedule with custom nextCheckAt and completedDay must never be overwritten
  const preservedSchedule = {
    companyId: 'comp-010',
    version: 1,
    nextCheckAt: Date.parse('2026-06-02T11:00:00.000Z'),
    slotHour: 18,
    timeZone: 'Asia/Jakarta',
    completedDay: '2026-06-02',
  };
  docs['orsonDailySchedules/comp-010'] = preservedSchedule;

  // Simulate a concurrent race where comp-020 gets created after getAll, right before batch.commit()
  const racedSchedule = {
    companyId: 'comp-020',
    version: 1,
    nextCheckAt: Date.parse('2026-06-02T12:00:00.000Z'),
    slotHour: 6,
    timeZone: 'America/New_York',
  };

  const db = createInstrumentedFirestore(docs, { supportsBatchCreate: true });
  const origGetAll = db.getAll.bind(db);
  let raced = false;
  db.getAll = async (...refs) => {
    const result = await origGetAll(...refs);
    if (!raced && refs.some((r) => r.path === 'orsonDailySchedules/comp-020')) {
      raced = true;
      db.store.set('orsonDailySchedules/comp-020', structuredClone(racedSchedule));
    }
    return result;
  };

  await runScheduledDailySupervisor({ db, now });

  assert.equal(db.store.get('system/orsonDailySchedule').version, 1);
  assert.deepEqual(db.store.get('orsonDailySchedules/comp-010'), preservedSchedule, 'existing schedule must not be overwritten');
  assert.deepEqual(db.store.get('orsonDailySchedules/comp-020'), racedSchedule, 'concurrently created schedule must not be overwritten');

  for (let i = 1; i <= 60; i++) {
    const cid = `comp-${String(i).padStart(3, '0')}`;
    if (cid === 'comp-010' || cid === 'comp-020') continue;
    const expectedZone = i % 2 === 0 ? 'Asia/Jakarta' : 'UTC';
    assert.deepEqual(db.store.get(`orsonDailySchedules/${cid}`), {
      companyId: cid,
      version: 1,
      ...referenceNextDeliverySlot(expectedZone, now),
    });
  }

  // Also test clean non-raced seedSchedules RPC count (60 companies must use <= 10 RPCs, not 120+)
  const cleanDb = createInstrumentedFirestore(docs, { supportsBatchCreate: true });
  await runScheduledDailySupervisor({ db: cleanDb, now });
  assert.equal(cleanDb.stats.transactions, 0, 'seedSchedules should not run per-company transactions');
  assert.ok(cleanDb.stats.rpcCalls <= 10, `expected <= 10 RPCs for 60-company seed, got ${cleanDb.stats.rpcCalls}`);
  assert.equal(cleanDb.stats.getAllCalls, 1, 'seedSchedules should batch existence checks via db.getAll');
});

test('bounded Firestore RPC and disease-report read counts prevent N*M fan-out across due company waves', async () => {
  const numCompanies = 40;
  const numActiveDiseaseReports = 20;
  const numLowStockFeeds = 6;
  const now = new Date('2026-06-01T23:05:00.000Z');
  const recentDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const recentDay = recentDate.slice(0, 10);

  const docs = {
    'system/orsonDailySchedule': { version: 1 },
  };
  for (let d = 1; d <= numActiveDiseaseReports; d++) {
    docs[`diseaseReports/dr-${d}`] = {
      companyId: 'other-farm',
      status: 'active',
      diseaseName: `WSSV-${d}`,
      diseaseType: 'viral',
      severity: 'high',
      notificationRadius: 50,
      location: { latitude: -6.2, longitude: 106.8 },
      reportDate: recentDate,
    };
  }
  for (let i = 1; i <= numCompanies; i++) {
    const cid = `comp-${String(i).padStart(3, '0')}`;
    docs[`companies/${cid}`] = {
      companyName: `Farm ${i}`,
      timeZone: 'Asia/Jakarta',
      primaryLocation: { latitude: -6.21, longitude: 106.81 },
    };
    docs[`orsonDailySchedules/${cid}`] = {
      companyId: cid,
      version: 1,
      nextCheckAt: Date.parse('2026-06-01T23:00:00.000Z'),
      slotHour: 6,
      timeZone: 'Asia/Jakarta',
    };
    for (let f = 1; f <= numLowStockFeeds; f++) {
      docs[`companies/${cid}/feeds/feed-${f}`] = {
        feedName: `Feed ${f}`,
        unit: 'kg',
        totalStock: 100,
        usageHistory: [{ date: recentDay, quantity: 350 }],
      };
    }
    docs[`companies/${cid}/ponds/pond-1`] = {
      pondName: 'Pond A1',
      cycleStatus: 'active',
      docStart: '2026-04-01',
      initialPopulation: 100000,
      samplings: [{ id: 's1', date: '2026-06-01', doMorning: 3.1, phMorning: 7.8, phEvening: 8.5, mbw: 12 }],
    };
  }

  const db = createInstrumentedFirestore(docs);
  const readers = typeof orsonTest.createDailySupervisorReaders === 'function'
    ? orsonTest.createDailySupervisorReaders(db, now)
    : {
      getCompanyInventoryForecasts: orsonTest.getCompanyInventoryForecasts,
      getNearbyActiveDiseaseReports: orsonTest.getNearbyActiveDiseaseReports,
      getPondRiskSummary: async (companyDoc, deliveryContext = {}) => {
        const pondsSnapshot = await companyDoc.ref.collection('ponds').get();
        return orsonTest.summarizePondRisks(pondsSnapshot, {
          timeZone: deliveryContext.timeZone || companyDoc.data()?.timeZone || 'UTC',
          now: deliveryContext.now || now,
        });
      },
    };

  const summary = await runScheduledDailySupervisor({ db, now, readers, batchSize: 100 });
  assert.equal(summary.completedCount, numCompanies);
  assert.equal(summary.failedCount, 0);

  // 1. Active disease reports must be queried ONCE per supervisor run (not once per company!)
  assert.equal(
    db.stats.diseaseReportQueries,
    1,
    `expected 1 global diseaseReports query across ${numCompanies} companies, got ${db.stats.diseaseReportQueries}`,
  );
  assert.equal(
    db.stats.diseaseReportReads,
    numActiveDiseaseReports,
    `expected ${numActiveDiseaseReports} disease report reads (1x), got ${db.stats.diseaseReportReads}`,
  );

  // 2. Due company docs must be fetched via batched db.getAll (1 call for 40 companies)
  assert.equal(db.stats.getAllCalls, 1, `expected 1 batched getAll call for due companies, got ${db.stats.getAllCalls}`);

  // 3. Notifications must use atomic .create(), NOT per-notification transactions
  const createdNotifications = [...db.store.keys()].filter((k) => k.startsWith('notifications/'));
  assert.equal(createdNotifications.length, numCompanies * (numLowStockFeeds + 1));
  assert.ok(
    db.stats.createCalls >= createdNotifications.length,
    `expected >= ${createdNotifications.length} atomic create calls, got ${db.stats.createCalls}`,
  );
  // Transactions should only be for manifest freeze + completion + schedule CAS (<= 4 per company), not 7+ per company
  assert.ok(
    db.stats.transactions <= numCompanies * 4,
    `expected <= ${numCompanies * 4} transactions (no per-notification transactions), got ${db.stats.transactions}`,
  );

  // 4. Standalone getNearbyActiveDiseaseReports still works lazily with preloaded reports or direct query
  const standaloneResult = await orsonTest.getNearbyActiveDiseaseReports(
    db,
    'comp-001',
    { latitude: -6.21, longitude: 106.81 },
  );
  assert.equal(standaloneResult.length, numActiveDiseaseReports);
  assert.equal(db.stats.diseaseReportQueries, 2, 'standalone call queries lazily');
});
