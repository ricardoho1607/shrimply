'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');

const delay = (ms) => (ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

class MockTimestamp {
  constructor(ms) {
    this._ms = ms;
    this.seconds = Math.floor(ms / 1000);
  }

  toDate() {
    return new Date(this._ms);
  }
}

function createMockFirestore(initialDocs, options = {}) {
  const {
    rttMs = 0,
    jitterMs = 0,
    supportsCount = true,
    supportsSelect = true,
    supportsOrderBy = true,
    supportsGetAll = true,
    failPaths = new Set(),
    failCollectionGroups = new Set(),
    failGetAll = false,
  } = options;

  const store = new Map(Object.entries(initialDocs));
  const byCollection = new Map();
  const byGroup = new Map();
  for (const [docPath, val] of store.entries()) {
    const parts = docPath.split('/');
    const colPath = parts.slice(0, -1).join('/');
    const groupName = parts[parts.length - 2];
    if (!byCollection.has(colPath)) byCollection.set(colPath, []);
    byCollection.get(colPath).push([docPath, val]);
    if (!byGroup.has(groupName)) byGroup.set(groupName, []);
    byGroup.get(groupName).push([docPath, val]);
  }
  const stats = {
    rpcCalls: 0,
    docReads: 0,
    countQueries: 0,
    getAllCalls: 0,
    bytesRead: 0,
    readPaths: [],
    selectCalls: [],
  };

  let jitterStep = 0;
  const waitLatency = async () => {
    const extra = jitterMs > 0 ? ((jitterStep++ * 7) % (jitterMs + 1)) : 0;
    const total = rttMs + extra;
    if (total > 0) await delay(total);
  };

  function makeSnap(docPath, selectFields = null) {
    const exists = store.has(docPath);
    let data;
    if (exists) {
      const raw = store.get(docPath);
      if (selectFields !== null) {
        data = {};
        for (const field of selectFields) {
          if (raw[field] !== undefined) data[field] = raw[field];
        }
      } else {
        data = raw;
      }
      stats.bytesRead += JSON.stringify(data).length;
    }
    const parts = docPath.split('/');
    const id = parts.at(-1);
    const parentDocPath = parts.slice(0, -2).join('/');
    return {
      id,
      exists,
      data: () => data,
      ref: {
        path: docPath,
        id,
        parent: {
          id: parts.at(-2),
          parent: parentDocPath
            ? {
                id: parts.at(-3),
                path: parentDocPath,
                parent: parts.length >= 4 ? { id: parts.at(-4) } : null,
              }
            : null,
        },
        collection: (sub) => makeColRef(`${docPath}/${sub}`),
      },
    };
  }

  function compareFirestoreValues(docVal, op, queryVal) {
    if (docVal === undefined || docVal === null) return false;
    if (op === '==') return docVal === queryVal;

    const docMs = docVal instanceof MockTimestamp ? docVal._ms : docVal instanceof Date ? docVal.getTime() : null;
    const qMs = queryVal instanceof MockTimestamp ? queryVal._ms : queryVal instanceof Date ? queryVal.getTime() : null;
    if (docMs !== null && qMs !== null) {
      if (op === '>=') return docMs >= qMs;
      if (op === '<=') return docMs <= qMs;
    }
    if (typeof docVal === 'string' && typeof queryVal === 'string') {
      if (op === '>=') return docVal >= queryVal;
      if (op === '<=') return docVal <= queryVal;
    }
    return false;
  }

  function makeColRef(colPath, filters = [], lim = null, selectFields = null, isGroup = false, orderField = null) {
    const getMatching = () => {
      let matched = isGroup ? (byGroup.get(colPath) || []) : (byCollection.get(colPath) || []);
      if (orderField) {
        matched = matched.filter(([, v]) => Object.prototype.hasOwnProperty.call(v, orderField));
      }
      if (filters.length) {
        matched = matched.filter(([, v]) => filters.every((f) => compareFirestoreValues(v[f.field], f.op, f.value)));
      }
      if (lim !== null) matched = matched.slice(0, lim);
      return matched;
    };

    const ref = {
      path: colPath,
      doc(id) {
        const p = `${colPath}/${id}`;
        return {
          path: p,
          id,
          collection: (sub) => makeColRef(`${p}/${sub}`),
          async get() {
            stats.rpcCalls += 1;
            stats.docReads += 1;
            stats.readPaths.push(p);
            await waitLatency();
            if (failPaths.has(p)) throw new Error(`Simulated doc failure: ${p}`);
            return makeSnap(p);
          },
          async set(data) {
            stats.rpcCalls += 1;
            store.set(p, data);
          },
        };
      },
      where(field, op, value) {
        return makeColRef(colPath, [...filters, { field, op, value }], lim, selectFields, isGroup, orderField);
      },
      limit(n) {
        return makeColRef(colPath, filters, n, selectFields, isGroup, orderField);
      },
      async add(data) {
        stats.rpcCalls += 1;
        const id = `auto-${stats.rpcCalls}`;
        store.set(`${colPath}/${id}`, data);
        return { id };
      },
      async get() {
        stats.rpcCalls += 1;
        stats.readPaths.push(isGroup ? `group:${colPath}` : colPath);
        await waitLatency();
        if (isGroup && failCollectionGroups.has(colPath)) {
          throw new Error(`Simulated collectionGroup failure: ${colPath}`);
        }
        if (!isGroup && failPaths.has(colPath)) {
          throw new Error(`Simulated collection failure: ${colPath}`);
        }
        const matched = getMatching();
        const docs = matched.map(([k]) => makeSnap(k, selectFields));
        stats.docReads += docs.length;
        return {
          docs,
          size: docs.length,
          empty: docs.length === 0,
          forEach: (fn) => docs.forEach(fn),
        };
      },
    };

    if (supportsOrderBy) {
      ref.orderBy = (field) => makeColRef(colPath, filters, lim, selectFields, isGroup, field);
    }

    if (supportsSelect) {
      ref.select = (...fields) => {
        stats.selectCalls.push({ colPath, isGroup, fields });
        return makeColRef(colPath, filters, lim, fields, isGroup, orderField);
      };
    }

    if (supportsCount) {
      ref.count = () => ({
        async get() {
          stats.rpcCalls += 1;
          stats.countQueries += 1;
          stats.readPaths.push(`count:${isGroup ? 'group:' : ''}${colPath}`);
          await waitLatency();
          if (isGroup && failCollectionGroups.has(colPath)) {
            throw new Error(`Simulated collectionGroup count failure: ${colPath}`);
          }
          if (!isGroup && failPaths.has(colPath)) {
            throw new Error(`Simulated collection count failure: ${colPath}`);
          }
          const matched = getMatching();
          stats.docReads += Math.max(1, Math.ceil(matched.length / 1000));
          return { data: () => ({ count: matched.length }) };
        },
      });
    }

    return ref;
  }

  const db = {
    stats,
    store,
    collection: (name) => makeColRef(name),
    collectionGroup: (name) => makeColRef(name, [], null, null, true),
    doc: (docPath) => makeColRef(docPath.split('/').slice(0, -1).join('/')).doc(docPath.split('/').at(-1)),
  };

  if (supportsGetAll) {
    db.getAll = async (...refs) => {
      stats.rpcCalls += 1;
      stats.getAllCalls += 1;
      stats.docReads += refs.length;
      await waitLatency();
      if (failGetAll) throw new Error('Simulated getAll failure');
      return refs.map((r) => makeSnap(r.path));
    };
  }

  return db;
}

function loadHandlersWithMock({ metricsPath = path.join(__dirname, 'adminMetrics.js'), intelligencePath = path.join(__dirname, 'adminIntelligence.js') } = {}) {
  let activeDb = null;
  const mockAdmin = {
    firestore: () => activeDb,
  };
  mockAdmin.firestore.FieldValue = { serverTimestamp: () => 'SERVER_TS' };

  const origLoad = Module._load;
  const adminCorePath = path.join(__dirname, 'adminIntelligenceCore.js');
  const founderAccessPath = path.join(__dirname, 'shared', 'founderAccess.js');

  delete require.cache[metricsPath];
  delete require.cache[intelligencePath];

  Module._load = function (request, parent, isMain) {
    if (request === './firebaseAdmin') return mockAdmin;
    if (request === './shared/guardedCallable') {
      return { onCall: (_opts, handler) => handler };
    }
    if (request === './abuseProtection') {
      return {
        enforceFixedWindowLimits: async () => {},
        logCallableAppCheckStatus: () => {},
      };
    }
    if (request === './adminIntelligenceCore') {
      return origLoad.call(this, adminCorePath, parent, isMain);
    }
    if (request === './shared/founderAccess') {
      return origLoad.call(this, founderAccessPath, parent, isMain);
    }
    return origLoad.apply(this, arguments);
  };

  try {
    const metricsMod = require(metricsPath);
    const intelligenceMod = require(intelligencePath)({ admin: mockAdmin });
    return {
      setDb: (db) => { activeDb = db; },
      getAdminMetrics: metricsMod.getAdminMetrics,
      searchAdminAccounts: intelligenceMod.searchAdminAccounts,
    };
  } finally {
    Module._load = origLoad;
  }
}

function buildPopulatedDataset({ numCompanies = 60, timestampMode = 'timestamp' } = {}) {
  const docs = {};
  const now = Date.now();
  const recentIso = new Date(now - 2 * 86_400_000).toISOString();
  const oldIso = new Date(now - 60 * 86_400_000).toISOString();
  const mkTs = (ms) => (timestampMode === 'timestamp' ? new MockTimestamp(ms) : new Date(ms).toISOString());

  const heavySamplings = Array.from({ length: 60 }, (_, idx) => ({
    id: `s-${idx}`,
    date: '2026-11-01',
    mbw: 12.5,
    phMorning: 7.8,
    phEvening: 8.2,
    doMorning: 5.1,
    feedData: { totalDailyFeed: 45, feedingResponse: 'normal' },
  }));
  const heavyUsageHistory = Array.from({ length: 80 }, (_, idx) => ({
    id: `u-${idx}`,
    date: '2026-11-01',
    quantity: 25,
    unitPrice: 18000,
    totalCost: 450000,
    pondId: 'pond-1',
  }));

  const numUsers = numCompanies * 4;
  for (let c = 1; c <= numCompanies; c += 1) {
    const cid = `comp-${c}`;
    docs[`companies/${cid}`] = {
      companyName: `Farm ${c}`,
      ownerId: `user-${c}`,
      ownerEmail: `owner${c}@example.com`,
      teamMembers: [`user-${c}`, `user-${c + numCompanies}`],
      farmType: 'vannamei',
      businessSize: c % 3 === 0 ? 'large' : 'medium',
      createdAt: c <= Math.max(2, Math.floor(numCompanies * 0.1)) ? recentIso : oldIso,
      primaryLocation: { country: c % 2 === 0 ? 'Indonesia' : 'Vietnam', city: 'Lampung' },
      unusedLargeBlob: 'x'.repeat(2000),
    };
    docs[`companies/${cid}/billing/current`] = {
      planId: c % 5 === 0 ? 'pro' : 'free',
      planName: c % 5 === 0 ? 'Pro' : 'Free',
      status: c % 11 === 0 ? 'past_due' : 'active',
    };
    for (let p = 1; p <= 8; p += 1) {
      docs[`companies/${cid}/ponds/pond-${p}`] = {
        pondName: `Pond ${p}`,
        cycleStatus: p <= 6 ? 'active' : 'ended',
        samplings: heavySamplings,
      };
      docs[`companies/${cid}/physicalPonds/pp-${p}`] = {
        pondName: `Pond ${p}`,
        status: p <= 6 ? 'active' : 'idle',
        notes: 'physical pond metadata '.repeat(20),
      };
    }
    docs[`companies/${cid}/cycles/cyc-1`] = { status: 'Active', notes: 'cycle notes '.repeat(20) };
    for (let f = 1; f <= 4; f += 1) {
      docs[`companies/${cid}/feeds/feed-${f}`] = { feedName: `Feed ${f}`, usageHistory: heavyUsageHistory };
      docs[`companies/${cid}/additives/add-${f}`] = { additiveName: `Add ${f}`, usageHistory: heavyUsageHistory };
    }
    for (let d = 1; d <= 4; d += 1) {
      docs[`companies/${cid}/aiUsage/2026-12-${20 + d}`] = {
        dateKey: `2026-12-${20 + d}`,
        updatedAt: recentIso,
        functions: { chat: 5, projection: 2 },
        debugPayload: 'd'.repeat(500),
      };
    }
  }

  for (let u = 1; u <= numUsers; u += 1) {
    const cid = `comp-${((u - 1) % numCompanies) + 1}`;
    docs[`users/user-${u}`] = {
      name: `User ${u}`,
      email: `user${u}@example.com`,
      phone: `+62812000${String(u).padStart(4, '0')}`,
      companyId: cid,
      role: u <= numCompanies ? 'owner' : 'technician',
      createdAt: u <= Math.max(4, Math.floor(numUsers * 0.05)) ? recentIso : oldIso,
      lastActive: u <= Math.floor(numUsers * 0.4) ? recentIso : oldIso,
      expoPushTokens: ['ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]'],
    };
  }

  for (let i = 0; i < 1500; i += 1) {
    docs[`notifications/n-${i}`] = {
      companyId: `comp-${(i % numCompanies) + 1}`,
      createdAt: i < 100 ? recentIso : oldIso,
      message: 'Alert body text '.repeat(15),
    };
  }
  for (let i = 0; i < 1000; i += 1) {
    docs[`requestLogs/rl-${i}`] = {
      companyId: `comp-${(i % numCompanies) + 1}`,
      timestamp: i < 75 ? mkTs(now - 2 * 86_400_000) : mkTs(now - 60 * 86_400_000),
      path: '/api/v1/ponds',
      body: 'payload '.repeat(30),
    };
  }
  for (let i = 0; i < 500; i += 1) {
    docs[`apiRequests/ar-${i}`] = {
      companyId: `comp-${(i % numCompanies) + 1}`,
      requestedAt: i < 25 ? mkTs(now - 2 * 86_400_000) : mkTs(now - 60 * 86_400_000),
      headers: 'header '.repeat(30),
    };
  }
  for (let i = 0; i < 30; i += 1) {
    docs[`joinRequests/jr-${i}`] = {
      status: i < 5 ? 'pending' : 'approved',
      userId: `user-${i + 1}`,
      companyId: `comp-${(i % numCompanies) + 1}`,
      requestedRole: 'technician',
      createdAt: i < 5 ? recentIso : oldIso,
    };
  }
  docs['marketplace_listings/ml-1'] = { title: 'Postlarvae', createdAt: recentIso };
  docs['diseaseReports/dr-1'] = { diseaseType: 'WSSV', createdAt: recentIso };

  return docs;
}

const FOUNDER_REQ = {
  auth: {
    uid: 'founder-1',
    token: { platformOwner: true, email: 'ricardofransiskusho@gmail.com' },
  },
  data: { days: 7 },
};

const DIR_REQ = {
  auth: {
    uid: 'founder-1',
    token: { platformOwner: true },
  },
  data: { page: 1, pageSize: 10 },
};

const stripGeneratedAt = (res) => ({ ...res, generatedAt: 'FIXED' });

test('getAdminMetrics preserves exact output parity across full-capability and fallback mocks while slashing payload and reads', async () => {
  const dataset = buildPopulatedDataset({ numCompanies: 60, timestampMode: 'timestamp' });
  const { setDb, getAdminMetrics } = loadHandlersWithMock();

  // Fast path: Firestore with .count(), .select(), .orderBy()
  const fastDb = createMockFirestore(dataset, {
    supportsCount: true,
    supportsSelect: true,
    supportsOrderBy: true,
  });
  setDb(fastDb);
  const fastRes = await getAdminMetrics(FOUNDER_REQ);

  // Fallback path: minimal mock with NO .count(), NO .select(), NO .orderBy() (forces full-doc reference scan)
  const fallbackDb = createMockFirestore(dataset, {
    supportsCount: false,
    supportsSelect: false,
    supportsOrderBy: false,
  });
  setDb(fallbackDb);
  const fallbackRes = await getAdminMetrics(FOUNDER_REQ);

  assert.deepStrictEqual(stripGeneratedAt(fastRes), stripGeneratedAt(fallbackRes));

  // Verify zero per-company aiUsage reads when collectionGroup('aiUsage') succeeded
  const perCompanyAiReads = fastDb.stats.readPaths.filter((p) => /^companies\/[^/]+\/aiUsage$/.test(p));
  assert.equal(perCompanyAiReads.length, 0, 'should not re-read companies/{id}/aiUsage per company');

  // Verify count queries were used for feeds, additives, and top-level collections
  assert.ok(fastDb.stats.countQueries >= 60 * 2 + 6, `expected count queries, got ${fastDb.stats.countQueries}`);

  // Verify massive payload & read reduction vs fallback full-doc scan, plus tight absolute bounds
  assert.ok(
    fastDb.stats.bytesRead * 50 < fallbackDb.stats.bytesRead,
    `expected >50x payload reduction (fast=${fastDb.stats.bytesRead}, fallback=${fallbackDb.stats.bytesRead})`,
  );
  assert.ok(
    fastDb.stats.bytesRead < 250_000,
    `expected <250 KB payload for 60 companies, got ${fastDb.stats.bytesRead}`,
  );
  assert.ok(
    fastDb.stats.docReads * 2.5 < fallbackDb.stats.docReads,
    `expected >2.5x doc read reduction (fast=${fastDb.stats.docReads}, fallback=${fallbackDb.stats.docReads})`,
  );
  assert.ok(
    fastDb.stats.docReads < 1800,
    `expected <1800 doc reads for 60 companies, got ${fastDb.stats.docReads}`,
  );
});

test('getAdminMetrics handles empty, partial, and edge-case datasets with exact output parity', async () => {
  const { setDb, getAdminMetrics } = loadHandlersWithMock();

  // 1. Completely empty database
  const emptyFastDb = createMockFirestore({});
  setDb(emptyFastDb);
  const emptyFast = await getAdminMetrics(FOUNDER_REQ);

  const emptyFallbackDb = createMockFirestore({}, { supportsCount: false, supportsSelect: false, supportsOrderBy: false });
  setDb(emptyFallbackDb);
  const emptyFallback = await getAdminMetrics(FOUNDER_REQ);

  assert.deepStrictEqual(stripGeneratedAt(emptyFast), stripGeneratedAt(emptyFallback));
  assert.equal(emptyFast.totals.users, 0);
  assert.equal(emptyFast.totals.companies, 0);
  assert.equal(emptyFast.totals.ponds, 0);

  // 2. Partial & edge-case dataset (missing ownerId, user without companyId owning a farm, unnamed ponds,
  //    multiple pending join requests, mixed timestamps, higher-precedence createdAt overriding timestamp,
  //    non-company aiUsage paths, UTC date-only boundary string)
  const now = Date.now();
  const recentIso = new Date(now - 2 * 86_400_000).toISOString();
  const oldIso = new Date(now - 45 * 86_400_000).toISOString();
  const utcMidnight = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
  utcMidnight.setUTCDate(utcMidnight.getUTCDate() - 6);
  const exactSinceDay = utcMidnight.toISOString().slice(0, 10);

  const edgeDocs = {
    'companies/c-no-ponds': {
      businessName: 'Zero Pond Farm',
      ownerEmail: 'fallback@farm.test',
      businessType: 'nursery',
      createdAt: recentIso,
    },
    'companies/c-setup': {
      companyName: 'Setup Farm',
      ownerId: 'u-owner-direct',
      teamMembers: ['u-owner-direct', 'u-tech-1'],
      createdAt: oldIso,
    },
    'companies/c-setup/physicalPonds/pp-1': { pondName: 'Pond Alpha', status: 'idle' },
    'companies/c-setup/physicalPonds/pp-2': { pondName: 'Pond Beta', activePondId: 'p-2' },
    'companies/c-setup/ponds/p-1': { pondName: 'Pond Alpha', cycleStatus: 'ended' },
    'companies/c-setup/ponds/p-unnamed': { cycleStatus: 'active' },
    'companies/c-setup/cycles/cyc-ended': { status: 'COMPLETED' },

    // Users
    'users/u-inferred-owner': {
      name: 'Inferred Owner',
      email: 'inferred@farm.test',
      role: 'co-owner',
      companyId: 'c-no-ponds',
      joinedDate: recentIso,
      lastActive: recentIso,
    },
    'users/u-owner-direct': {
      displayName: 'Direct Owner',
      email: 'direct@farm.test',
      role: 'owner',
      // Deliberately omit companyId to test firstOwnedCompanyNameByOwnerId fallback
      createdAt: oldIso,
      updatedAt: recentIso,
    },
    'users/u-tech-1': {
      name: 'Tech One',
      email: 'tech@farm.test',
      role: 'technician',
      companyId: 'c-setup',
      createdAt: oldIso,
      lastActive: oldIso,
      status: 'suspended',
    },
    'users/u-buyer': {
      name: 'Buyer One',
      email: 'buyer@farm.test',
      role: 'buyer',
      createdAt: recentIso,
    },

    // Multiple pending join requests for same user -> latest timestamp must win
    'joinRequests/jr-old': {
      status: 'pending',
      userId: 'u-tech-1',
      companyId: 'c-no-ponds',
      requestedRole: 'manager',
      requestedAt: oldIso,
    },
    'joinRequests/jr-new': {
      status: 'pending',
      userId: 'u-tech-1',
      companyId: 'c-setup',
      requestedRole: 'admin',
      requestedAt: recentIso,
    },

    // Non-company aiUsage paths must count toward platform totals, NOT any company's aiRequestCount
    'companies/c-setup/aiUsage/2026-12-24': {
      dateKey: '2026-12-24',
      updatedAt: recentIso,
      functions: { chat: 4, scan: 3 },
    },
    'users/u-tech-1/aiUsage/2026-12-24': {
      dateKey: '2026-12-24',
      updatedAt: recentIso,
      functions: { chat: 10 },
    },
    'companies/c-setup/nested/sub/aiUsage/2026-12-24': {
      dateKey: '2026-12-24',
      updatedAt: recentIso,
      functions: { chat: 5 },
    },
    'aiUsage/top-level-orphan': {
      dateKey: '2026-12-24',
      updatedAt: recentIso,
      functions: { chat: 2 },
    },

    // Higher-precedence createdAt (old / invalid) alongside recent timestamp in requestLogs -> must fall back and preserve exact JS precedence
    'requestLogs/rl-precedence-old': {
      createdAt: oldIso,
      timestamp: new MockTimestamp(now - 86_400_000),
    },
    'requestLogs/rl-precedence-invalid': {
      createdAt: 'not-a-valid-date',
      timestamp: new MockTimestamp(now - 86_400_000),
    },
    'requestLogs/rl-recent': {
      timestamp: new MockTimestamp(now - 86_400_000),
    },
    'requestLogs/rl-plain-seconds': {
      timestamp: { seconds: Math.floor((now - 86_400_000) / 1000) },
    },

    // ISO strings including exact UTC date-only boundary in apiRequests
    'apiRequests/ar-boundary-day': {
      requestedAt: exactSinceDay,
    },
    'apiRequests/ar-recent-iso': {
      requestedAt: recentIso,
    },
    'apiRequests/ar-old-iso': {
      requestedAt: oldIso,
    },
  };

  const fastDb = createMockFirestore(edgeDocs);
  setDb(fastDb);
  const fastRes = await getAdminMetrics(FOUNDER_REQ);

  const fallbackDb = createMockFirestore(edgeDocs, { supportsCount: false, supportsSelect: false, supportsOrderBy: false });
  setDb(fallbackDb);
  const fallbackRes = await getAdminMetrics(FOUNDER_REQ);

  assert.deepStrictEqual(stripGeneratedAt(fastRes), stripGeneratedAt(fallbackRes));

  // Verify non-company aiUsage paths were NOT attributed to c-setup
  const setupRow = fastRes.companies.find((c) => c.id === 'c-setup');
  assert.equal(setupRow.aiRequestCount, 7, 'only companies/c-setup/aiUsage/* should count for c-setup');
  assert.equal(fastRes.totals.aiRequests, 24, 'platform total includes all aiUsage collectionGroup docs');
  assert.equal(fastRes.period.requestLogs, 2, 'higher-precedence createdAt old/invalid must not be counted as recent');
  assert.equal(fastRes.period.apiRequests, 2, 'UTC date-only boundary string and recent ISO string must both count');

  // Verify 30-day window parity as well
  setDb(createMockFirestore(edgeDocs));
  const fast30 = await getAdminMetrics({ ...FOUNDER_REQ, data: { days: 30 } });
  setDb(createMockFirestore(edgeDocs, { supportsCount: false, supportsSelect: false, supportsOrderBy: false }));
  const fallback30 = await getAdminMetrics({ ...FOUNDER_REQ, data: { days: 30 } });
  assert.deepStrictEqual(stripGeneratedAt(fast30), stripGeneratedAt(fallback30));
});

test('getAdminMetrics degrades gracefully on slow/failing optional reads and preserves required-read & auth errors', async () => {
  const dataset = buildPopulatedDataset({ numCompanies: 6, timestampMode: 'timestamp' });
  const { setDb, getAdminMetrics } = loadHandlersWithMock();

  // Auth checks still fail closed
  setDb(createMockFirestore(dataset));
  await assert.rejects(
    () => getAdminMetrics({ auth: null, data: { days: 7 } }),
    (err) => err.code === 'unauthenticated',
  );
  await assert.rejects(
    () => getAdminMetrics({ auth: { uid: 'u1', token: { role: 'owner' } }, data: { days: 7 } }),
    (err) => err.code === 'permission-denied',
  );

  // Failing required collection throws internal HttpsError
  setDb(createMockFirestore(dataset, { failPaths: new Set(['users']) }));
  await assert.rejects(
    () => getAdminMetrics(FOUNDER_REQ),
    (err) => err.code === 'internal',
  );

  // Failing optional collections + failing collectionGroup('aiUsage') + jittery latency still succeed gracefully
  const degradedDb = createMockFirestore(dataset, {
    rttMs: 2,
    jitterMs: 5,
    failCollectionGroups: new Set(['aiUsage']),
    failPaths: new Set([
      'notifications',
      'requestLogs',
      'companies/comp-1/ponds',
      'companies/comp-2/feeds',
    ]),
  });
  setDb(degradedDb);
  const res = await getAdminMetrics(FOUNDER_REQ);

  assert.equal(res.totals.notifications, 0);
  assert.equal(res.totals.requestLogs, 0);
  assert.equal(res.period.requestLogs, 0);
  assert.equal(res.totals.aiRequests, 0);
  // When collectionGroup('aiUsage') fails, per-company fallback still populates company aiRequestCount
  const comp1 = res.companies.find((c) => c.id === 'comp-1');
  const comp2 = res.companies.find((c) => c.id === 'comp-2');
  assert.equal(comp1.pondCount, 8, 'physicalPonds still counted when ponds subcollection fails');
  assert.equal(comp1.aiRequestCount, 28, 'falls back to per-company aiUsage when collectionGroup fails');
  assert.equal(comp2.feedItemCount, 0, 'failed feeds count degrades to 0');
});

test('searchAdminAccounts batches billing reads via db.getAll (250 companies in 4 RPCs) with exact parity and chunking', async () => {
  const dataset = buildPopulatedDataset({ numCompanies: 250, timestampMode: 'timestamp' });
  // Add an orphaned company (0 users) and a user pointing to a missing company
  dataset['companies/comp-orphan'] = {
    companyName: 'Orphan Farm',
    primaryLocation: { country: 'Thailand' },
  };
  dataset['companies/comp-orphan/billing/current'] = { planId: 'enterprise', status: 'active' };
  dataset['users/user-dangling'] = {
    name: 'Dangling User',
    email: 'dangling@example.com',
    companyId: 'comp-deleted',
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    lastActive: new Date(Date.now() - 86_400_000).toISOString(),
  };
  // Missing billing/current for comp-1
  delete dataset['companies/comp-1/billing/current'];

  const { setDb, searchAdminAccounts } = loadHandlersWithMock();

  const fastDb = createMockFirestore(dataset, { supportsGetAll: true, supportsSelect: true });
  setDb(fastDb);
  const fastRes = await searchAdminAccounts(DIR_REQ);

  const fallbackDb = createMockFirestore(dataset, { supportsGetAll: false, supportsSelect: false });
  setDb(fallbackDb);
  const fallbackRes = await searchAdminAccounts(DIR_REQ);

  assert.deepStrictEqual(fastRes, fallbackRes);

  // Verify RPC reduction: 1 (users) + 1 (companies) + 1 (getAll) + 1 (audit add) = 4 RPCs!
  assert.equal(fastDb.stats.rpcCalls, 4, `expected 4 RPCs for 250 companies, got ${fastDb.stats.rpcCalls}`);
  assert.equal(fastDb.stats.getAllCalls, 1, 'expected 1 batched getAll call for 250 companies');
  assert.ok(fallbackDb.stats.rpcCalls > 250, 'fallback without getAll should issue per-company reads');
  assert.ok(fastDb.stats.bytesRead < fallbackDb.stats.bytesRead, 'select projection should reduce directory payload bytes');

  // Verify filters & search parity
  const filteredReq = {
    auth: DIR_REQ.auth,
    data: {
      search: 'farm 5',
      filters: { plan: 'Pro', country: 'Vietnam', status: 'Healthy', activity: '7d', registered: '365d' },
      page: 1,
      pageSize: 5,
    },
  };
  setDb(createMockFirestore(dataset, { supportsGetAll: true, supportsSelect: true }));
  const fastFiltered = await searchAdminAccounts(filteredReq);
  setDb(createMockFirestore(dataset, { supportsGetAll: false, supportsSelect: false }));
  const fallbackFiltered = await searchAdminAccounts(filteredReq);
  assert.deepStrictEqual(fastFiltered, fallbackFiltered);

  // Verify chunking above 500 companies (650 companies -> 2 getAll chunks -> 5 total RPCs)
  const largeDataset = buildPopulatedDataset({ numCompanies: 650, timestampMode: 'timestamp' });
  const largeDb = createMockFirestore(largeDataset, { supportsGetAll: true, supportsSelect: true });
  setDb(largeDb);
  const largeRes = await searchAdminAccounts(DIR_REQ);
  assert.equal(largeDb.stats.getAllCalls, 2, '650 companies should be chunked into 2 getAll calls');
  assert.equal(largeDb.stats.rpcCalls, 5, 'expected 5 total RPCs for 650 companies');
  assert.equal(largeRes.platformTotal, 2000, 'users query limit(2000) preserved');
});

test('searchAdminAccounts degrades gracefully when db.getAll fails and enforces platform-owner auth', async () => {
  const dataset = buildPopulatedDataset({ numCompanies: 10, timestampMode: 'timestamp' });
  const { setDb, searchAdminAccounts } = loadHandlersWithMock();

  // Auth checks preserved
  setDb(createMockFirestore(dataset));
  await assert.rejects(
    () => searchAdminAccounts({ auth: null, data: {} }),
    (err) => err.code === 'unauthenticated',
  );
  await assert.rejects(
    () => searchAdminAccounts({ auth: { uid: 'u1', token: { role: 'owner' } }, data: {} }),
    (err) => err.code === 'permission-denied',
  );

  // If getAll throws, falls back cleanly to per-company getBilling; a single failing billing doc becomes {}
  const failingBatchDb = createMockFirestore(dataset, {
    supportsGetAll: true,
    failGetAll: true,
    failPaths: new Set(['companies/comp-5/billing/current']),
  });
  setDb(failingBatchDb);
  const res = await searchAdminAccounts({
    auth: DIR_REQ.auth,
    data: { page: 1, pageSize: 50 },
  });

  assert.equal(res.platformTotal, 40);
  // comp-10 still got its 'Pro' plan via fallback, while comp-5 degraded to 'Unavailable'
  const comp10User = res.users.find((u) => u.farmName === 'Farm 10');
  const comp5User = res.users.find((u) => u.farmName === 'Farm 5');
  assert.equal(comp10User.plan, 'Pro');
  assert.equal(comp5User.plan, 'Unavailable');
});
