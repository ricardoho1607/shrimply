'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadData, farmRecords, responseFor, overview, paidPayment } = require('./founderDashboardData');
const { __test: { assertFounder } } = require('./founderDashboard');

test('management API and recovery job explicitly use the Firebase Admin runtime identity', () => {
  const functions = require('./founderDashboard');
  for (const name of ['founderDashboardApi', 'reconcileFounderAccess']) {
    assert.equal(functions[name].__endpoint.serviceAccountEmail, 'firebase-adminsdk-fbsvc@investashrimp-5d9e5.iam.gserviceaccount.com');
  }
});

test('fresh owner claims are required even when token claims were previously valid', async () => {
  const auth = { verifyIdToken: async (_, revoked) => { assert.equal(revoked, true); return { uid: 'fxksp6HpzgVxPwPJHfqiRZp3b482', platformOwner: true }; }, getUser: async uid => ({ uid, email: 'ricardofransiskusho@gmail.com', disabled: false, customClaims: {} }) };
  await assert.rejects(assertFounder(auth, 'Bearer token'), error => error.status === 403);
  auth.getUser = async uid => ({ uid, email: 'ricardofransiskusho@gmail.com', disabled: false, customClaims: { platformOwner: true } });
  await assertFounder(auth, 'Bearer token');
  await assert.rejects(assertFounder(auth, ''), error => error.status === 401);
});

test('sampling feed alone and baseline estimates are not feeding activity', () => {
  const records = farmRecords([{ id: 'pond', companyId: 'company', samplings: [
    { id: 'sample', date: '2026-10-02', mbw: 3, feed: 100 },
    { date: '2026-10-02', mbw: 3, isBaselineEstimate: true },
    { date: '2026-10-02', feedData: { totalDailyFeed: '25' }, phMorning: 7 },
  ] }]);
  assert.deepEqual(records.map(row => row.kind), ['sampling', 'feeding', 'waterQuality']);
});

test('pagination continues after the last returned record without skipping', () => {
  const snapshot = { companies: ['a', 'B', 'c'].map(id => ({ company: { id } })), users: [], audit: [], asOf: new Date().toISOString() };
  const first = responseFor(snapshot, '/companies', { limit: 2 });
  const next = responseFor(snapshot, '/companies', { limit: 2, cursor: first.meta.nextCursor });
  assert.deepEqual(first.data.map(row => row.id), ['B', 'a']);
  assert.deepEqual(next.data.map(row => row.id), ['c']);
});

test('collections exclude sandbox, deduplicate transactions and respect reporting period', () => {
  const now = Date.parse('2026-10-02T12:00:00Z');
  const payment = { id: 'one', transactionId: 'transaction', amount: 150000, currency: 'IDR', environment: 'production', status: 'settlement', recordedPaymentAt: '2026-10-01T12:00:00Z' };
  const company = { company: { id: 'company', activity7d: false, activity30d: false }, subscription: { payments: [payment, { ...payment, id: 'duplicate' }, { ...payment, transactionId: 'old', recordedPaymentAt: '2026-08-01T00:00:00Z' }, { ...payment, transactionId: 'sandbox', environment: 'sandbox' }] }, records: [], dailyUsage: [], orson: { estimatedCostUsd: null } };
  assert.equal(paidPayment({ ...payment, environment: 'sandbox' }), false);
  const result = overview({ now, companies: [company], users: [] }, 7);
  assert.equal(result.collectedPaymentsIdr.value, 150000);
  assert.equal(result.recordedEstimatedCostUsd.value, null);
  assert.equal(result.activeCompanies7d.value, 0);
});

function directoryDb(profiles) {
  return {
    collection: name => ({
      orderBy() { return this; },
      limit() { return this; },
      async get() {
        return { docs: name === 'users' ? profiles.map(({ id, ...data }) => ({ id, data: () => data })) : [] };
      },
    }),
  };
}

test('loadData keeps profile order then appends unique Auth identities in first-seen order', async () => {
  const db = directoryDb([
    { id: 'profile-only', name: 'Local' },
    { id: 'deleted', founderAccountDeleted: true, companyId: 'old' },
    { id: 'matched', name: 'Profile', companyId: 'farm' },
    { id: 'gone', founderAccountDeleted: true },
  ]);
  const identity = (uid, displayName) => ({ uid, displayName, metadata: {}, disabled: false });
  const auth = {
    async listUsers(size, token) {
      assert.equal(size, 1000);
      if (!token) return { users: [identity('extra', 'First'), identity('deleted', 'Auth')], pageToken: 'next' };
      assert.equal(token, 'next');
      return { users: [identity('matched', 'Other'), identity('extra', 'Latest')] };
    },
  };
  const { users } = await loadData(db, auth, 0);
  assert.deepEqual(users.map(({ id, name, companyId, disabled }) => [id, name, companyId, disabled]), [
    ['profile-only', 'Local', null, null],
    ['matched', 'Profile', 'farm', false],
    ['extra', 'Latest', null, false],
    ['deleted', 'Auth', null, false],
  ]);
});

test('loadData rejects a failed Auth page instead of returning a partial directory', async () => {
  const failure = new Error('Auth read dropped');
  const auth = {
    async listUsers(size, token) {
      if (token) throw failure;
      return { users: [{ uid: 'first', metadata: {} }], pageToken: 'next' };
    },
  };
  await assert.rejects(loadData(directoryDb([]), auth, 0), failure);
});

test('overview counts each company once per UTC day across unsorted records and windows', () => {
  const now = Date.parse('2026-10-19T12:00:00Z');
  const farm = (...dates) => ({
    company: { activity7d: false, activity30d: false }, subscription: { payments: [] },
    dailyUsage: [], orson: { estimatedCostUsd: null }, records: dates.map(date => ({ date })),
  });
  const today = '2026-10-19T13:00:00Z';
  const first = farm('2026-09-19T23:59:59Z', '2026-10-13T00:00:00Z', today,
    '2026-09-20T00:00:00Z', '2026-10-13T23:59:59Z', today);
  const snapshot = { now, users: [], companies: [first, farm(today, today), farm()] };
  const weekly = responseFor(snapshot, '/overview', { days: '7' });
  assert.deepEqual(weekly.data.dailyGrowth.map(day => day.activeCompanies), [1, 0, 0, 0, 0, 0, 2]);
  assert.equal(weekly.data.activeCompanies7d.value, 0);
  assert.ok(weekly.meta.warnings.some(text => text.startsWith('Future-dated')));
  const monthly = responseFor(snapshot, '/overview', {});
  assert.equal(monthly.data.dailyGrowth.length, 30);
  assert.equal(monthly.data.dailyGrowth[0].activeCompanies, 1);
  assert.deepEqual(monthly.data.dailyGrowth.slice(-7), weekly.data.dailyGrowth);
  assert.deepEqual(responseFor(snapshot, '/overview', { days: '7' }), weekly);
});

test('future warnings check the exact time even after the last visible activity day is counted', () => {
  const now = Date.parse('2026-10-19T12:00:00Z');
  const records = Array.from({ length: 7 }, (_, i) => ({ date: new Date(now - i * 86400000).toISOString() }));
  const snapshot = { now, users: [], companies: [{
    company: {}, subscription: { payments: [] }, dailyUsage: [], orson: {}, records,
  }] };
  const read = () => responseFor(snapshot, '/overview', { days: '7' });
  const before = read();
  assert.ok(!before.meta.warnings.some(text => text.startsWith('Future-dated')));
  records.push({ date: '2026-10-19T12:00:00.001Z' });
  assert.ok(read().meta.warnings.some(text => text.startsWith('Future-dated')));
  records.pop();
  records.push({ date: '2026-10-19T13:00:00+02:00' });
  assert.deepEqual(read(), before);
  records.push({ date: '2026-10-20T00:00:00Z' });
  const after = read();
  assert.deepEqual(after.data, before.data);
  assert.ok(after.meta.warnings.some(text => text.startsWith('Future-dated')));
});

test('loadData batches company singleton reads via db.getAll and projects pond fields', async () => {
  const getAllCalls = [];
  const pondSelects = [];
  const emptySnap = { docs: [], size: 0, empty: true };
  const docRef = path => ({
    path,
    collection: name => colRef(`${path}/${name}`),
    get: async () => ({ exists: false, data: () => undefined }),
  });
  const colRef = path => ({
    path,
    doc: id => docRef(`${path}/${id}`),
    where() { return this; },
    orderBy() { return this; },
    limit() { return this; },
    select(...fields) {
      if (path.endsWith('/ponds')) pondSelects.push(fields);
      return this;
    },
    get: async () => {
      if (path === 'companies') {
        return {
          docs: ['c1', 'c2'].map(id => ({
            id,
            createTime: { toDate: () => new Date('2026-01-01T00:00:00Z') },
            data: () => ({ companyName: `Farm ${id}` }),
          })),
        };
      }
      return emptySnap;
    },
  });
  const db = {
    collection: name => colRef(name),
    getAll: async (...refs) => {
      getAllCalls.push(refs.map(ref => ref.path));
      return refs.map(() => ({ exists: false, data: () => undefined }));
    },
  };
  const auth = { listUsers: async () => ({ users: [] }) };
  const data = await loadData(db, auth, Date.parse('2026-10-19T12:00:00Z'));
  assert.equal(data.companies.length, 2);
  assert.equal(getAllCalls.length, 1, 'all singleton docs in a wave should batch into one db.getAll call');
  assert.equal(getAllCalls[0].length, 12);
  assert.deepEqual(pondSelects, [['cycleStatus', 'samplings'], ['cycleStatus', 'samplings']]);
});
