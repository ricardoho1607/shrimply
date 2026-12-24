'use strict';
const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { initializeTestEnvironment, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc } = require('firebase/firestore');
const { createFinanceIndex, indexEntry, summarizeEntries, selectEntries } = require('./webFinanceIndex');
const { nextDeliverySlot, ensureFarmSchedule, runScheduledDailySupervisor } = require('./orsonDailySchedule');
const { scopeExpenseRecords } = require('./shared/orsonDomain/financeExpenseAllocation');
const { calculatePondMetricsWithHarvest } = require('./shared/orsonDomain/pondCalculations');
const { getEnterprisePondStatus } = require('./shared/orsonDomain/enterpriseBlocks');
const { getFarmDateKey, getFarmOperationalDateKey } = require('./shared/orsonDomain/farmDate');
let app, db, env, handlers, store;
before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Local emulator is required');
  process.env.NODE_ENV = 'test';
  const projectId = 'demo-shrimply-efficiency';
  process.env.GCLOUD_PROJECT = projectId;
  app = initializeApp({ projectId });
  const admin = require('./firebaseAdmin');
  db = admin.firestore();
  mock.method(admin, 'auth', () => ({ getUser: async uid => ({ uid, disabled: false }) }));
  handlers = require('./webEfficiency');
  store = createFinanceIndex(db, admin.firestore.FieldValue);
  env = await initializeTestEnvironment({ projectId, firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
});
after(async () => { mock.restoreAll(); await env?.cleanup(); if (app) await deleteApp(app); });
beforeEach(async () => {
  await env.clearFirestore();
  await db.doc('companies/farm').set({ ownerId: 'owner', teamMembers: ['owner', 'tech'], timeZone: 'Asia/Jakarta' });
  await db.doc('users/owner').set({ companyId: 'farm', role: 'owner' });
  await db.doc('users/tech').set({ companyId: 'farm', role: 'technician' });
});
const call = (name, data = {}, uid = 'owner') => handlers[name].run({ auth: uid ? { uid, token: {} } : null, data: { companyId: 'farm', ...data } });
const put = (collection, id, data) => db.doc(`companies/farm/${collection}/${id}`).set(data);

test('finance totals and search span every page; edits, payments, deletes and duplicate events stay correct', async () => {
  const batch = db.batch();
  for (let i = 0; i < 121; i++) batch.set(db.doc(`companies/farm/expenses/e${i}`), {
    amount: 10, date: '2026-10-01', timestamp: i + 1, item: i === 0 ? 'Old shrimp feed' : 'Feed', category: 'Production', cycleId: 'c1',
  });
  batch.set(db.doc('companies/farm/revenues/r1'), { amount: 2000, date: '2026-10-02', item: 'Harvest', category: 'Sales', cycleId: 'c1' });
  await batch.commit();
  let view = await call('getWebFinanceView', { scope: 'all', type: 'expense' });
  assert.equal(view.summary.totalExpense, 1210);
  assert.equal(view.summary.totalIncome, 2000);
  assert.equal(view.summary.profit, 790);
  assert.equal(view.summary.count, 122);
  assert.equal(view.pageIds.length, 50);
  const ids = [...view.pageIds];
  while (view.nextCursor) {
    view = await call('getWebFinanceView', { cursor: view.nextCursor });
    ids.push(...view.pageIds);
  }
  assert.equal(ids.length, 121);
  assert.equal(new Set(ids).size, 121);
  assert.deepEqual((await call('getWebFinanceView', { search: 'old shrimp' })).pageIds, ['expense:e0']);
  await put('expenses', 'e0', { amount: 70, date: '2026-10-01', item: 'Edited', category: 'Production', cycleId: 'c1', settlements: [{ amount: 30 }] });
  view = await call('getWebFinanceView', { changed: { type: 'expense', id: 'e0' }, search: 'edited' });
  assert.equal(view.summary.totalExpense, 1270);
  assert.equal(view.records.find(row => row.id === 'e0').settlements[0].amount, 30);
  await store.sync('farm', 'expense', 'e0');
  await store.sync('farm', 'expense', 'e0');
  assert.equal(summarizeEntries((await store.read('farm')).entries).totalExpense, 1270);
  await db.doc('companies/farm/expenses/e0').delete();
  view = await call('getWebFinanceView', { changed: { type: 'expense', id: 'e0' }, cursor: 'expense:e0' });
  assert.equal(view.summary.totalExpense, 1200);
  assert.equal(view.resetRequired, true);
  await put('expenses', 'e1', { amount: 10, voided: true });
  await store.sync('farm', 'expense', 'e1');
  assert.equal(summarizeEntries((await store.read('farm')).entries).totalExpense, 1190);
});

test('index matches canonical mixed-cycle, legacy and invalid-amount calculations; source bills remain whole', async () => {
  const ponds = [{ id: 'p', cycleId: 'c2', pondCycleId: 'pc' }];
  await put('ponds', 'p', { ...ponds[0], createdAt: 1 });
  const expenses = [
    { id: 'split', amount: 100, cycleId: 'c1', pondAllocations: [{ pondId: 'a', cycleId: 'c1', amount: 40 }, { pondId: 'p', cycleId: 'c2', amount: 60 }] },
    { id: 'legacy', amount: 20, pondId: 'p' },
    { id: 'invalid', amount: 'bad', cycleId: 'c3' },
  ];
  for (const expense of expenses) await put('expenses', expense.id, { date: '2026-10-01', item: expense.id, category: 'Test', ...expense });
  for (const scope of ['all', 'c1', 'c2', 'c3']) {
    const expected = scopeExpenseRecords(expenses, scope, ponds);
    const total = expected.reduce((sum, row) => sum + (Number.isFinite(Number(row.amount)) ? Number(row.amount) : NaN), 0);
    const view = await call('getWebFinanceView', { scope, includePonds: true });
    assert.equal(view.summary.totalExpense, Number.isNaN(total) ? null : total);
    assert.equal(view.summary.expenseCount, expected.length);
    if (scope === 'c2') assert.equal(view.records.find(row => row.id === 'split').amount, 100);
  }
  // A legacy pond's cycle change rebuilds the projection without changing the bill.
  const before = await db.doc('companies/farm/ponds/p').get();
  await db.doc('companies/farm/ponds/p').update({ cycleId: 'c4' });
  const after = await db.doc('companies/farm/ponds/p').get();
  await handlers.onWebPondChange.run({ params: { companyId: 'farm' }, data: { before, after } });
  assert.equal((await call('getWebFinanceView', { scope: 'c4' })).summary.totalExpense, 20);
  const entry = indexEntry('a', 'expense', { amount: 1, item: 'foo', category: 'bar' });
  assert.equal(selectEntries([entry], { search: 'foo\nbar' }).selected.length, 0);
});

test('new APIs recheck membership and permissions; private indexes and schedules are inaccessible to clients', async () => {
  await assert.rejects(call('getWebFinanceView', {}, 'tech'), { code: 'permission-denied' });
  await assert.rejects(call('getWebPondOverview', {}, 'outsider'), { code: 'permission-denied' });
  await assert.rejects(call('getWebFinanceView', {}, null), { code: 'unauthenticated' });
  await call('getWebFinanceView');
  await db.doc('users/owner').update({ founderAccessSuspended: true });
  await assert.rejects(call('getWebFinanceView'), { code: 'permission-denied' });
  const client = env.authenticatedContext('tech').firestore();
  for (const path of ['companies/farm/webReadModels/finance', 'companies/farm/webReadModels/finance/shards/0', 'orsonDailySchedules/farm']) {
    await assertFails(getDoc(doc(client, path)));
    await assertFails(setDoc(doc(client, path), { ready: true }));
  }
});

test('compact dashboard keeps biological values, trends, health and today badges; selectors omit histories', async () => {
  const now = new Date(), zone = 'Asia/Jakarta', date = getFarmDateKey(now, zone), operationalDate = getFarmOperationalDateKey(now, zone);
  const pond = { id: 'p', pondName: 'Pond', cycleId: 'c1', pondCycleId: 'p', createdAt: 1,
    initialPopulation: 10000, initialWeight: 0.5, pondArea: 1000, docStart: '2026-09-01',
    samplings: [{ date: '2026-09-02', mbw: 1, mortality: 2, feed: 3 }, { date, mbw: 12, mortality: 2, feed: 9, phMorning: '7.5', phEvening: '8', doMorning: '5', doEvening: '6' }],
    mortalityRecords: [{ date: '2026-09-02', count: 10 }], feedHistory: [{ lots: 'not required' }],
  };
  await put('ponds', 'p', pond);
  const response = await call('getWebPondOverview');
  const result = response.ponds[0];
  const canonical = calculatePondMetricsWithHarvest(pond, zone, { currentDateKey: operationalDate });
  assert.equal(result.webOverview.metrics.biomass, canonical.currentBiomass);
  assert.equal(result.webOverview.metrics.population, canonical.currentPopulation);
  assert.equal(result.webOverview.metrics.doc, canonical.doc);
  assert.equal(result.webOverview.metrics.ph, 7.75);
  assert.equal(result.webOverview.metrics.dissolvedOxygen, 5.5);
  assert.deepEqual(result.webOverview.enterpriseStatus, JSON.parse(JSON.stringify(getEnterprisePondStatus(pond, zone))));
  const previous = calculatePondMetricsWithHarvest({ ...pond, samplings: pond.samplings.slice(0, 1) }, zone, { currentDateKey: operationalDate });
  assert.equal(result.webOverview.previous.currentBiomass, previous.currentBiomass);
  assert.deepEqual(result.samplings.map(row => row.date), [date]);
  assert.equal(result.mortalityRecords, undefined);
  assert.equal(result.feedHistory, undefined);
  const choices = (await call('getWebFinanceView', { includePonds: true })).ponds;
  assert.equal(choices[0].samplings, undefined);
  assert.equal(choices[0].webOverview, undefined);
  // Final harvests must still prevent operation entry, including old records.
  await put('harvestRecords', 'h', { date, cycleId: 'c1', ponds: [{ pondId: 'p', harvestType: 'final' }] });
  assert.deepEqual((await call('getWebPondOverview')).ponds[0].finalHarvestDates, [date]);
});

test('due-only supervisor processes all farms, skips successful evenings and resumes next morning', async () => {
  const start = new Date('2026-10-02T05:30:00Z');
  await db.doc('companies/farm').delete();
  // Exercise both company bootstrap pagination and more than 25 due farms.
  for (let n = 0; n < 260; n++) await db.doc(`companies/f${String(n).padStart(3, '0')}`).set({ timeZone: 'UTC' });
  const readers = { getCompanyInventoryForecasts: async () => [], getNearbyActiveDiseaseReports: async () => [],
    getPondRiskSummary: async () => ({ warningFindings: [], watchFindings: [], biosecurityFindings: [] }) };
  let reads = 0;
  readers.getCompanyInventoryForecasts = async () => { reads++; return []; };
  assert.equal((await runScheduledDailySupervisor({ db, now: start, readers })).processedCount, 0);
  const morning = await runScheduledDailySupervisor({ db, now: new Date('2026-10-02T06:00:00Z'), readers, batchSize: 27 });
  assert.equal(morning.completedCount, 260);
  assert.equal(reads, 260);
  assert.equal((await runScheduledDailySupervisor({ db, now: new Date('2026-10-02T06:15:00Z'), readers })).processedCount, 0);
  const evening = await runScheduledDailySupervisor({ db, now: new Date('2026-10-02T18:00:00Z'), readers });
  assert.equal(evening.skippedCount, 260);
  assert.equal(reads, 260);
  assert.equal((await runScheduledDailySupervisor({ db, now: new Date('2026-10-03T06:00:00Z'), readers })).completedCount, 260);
  assert.equal(reads, 520);
});

test('failed morning delivery retries in evening; duplicate dispatcher cannot duplicate notifications', async () => {
  await db.doc('companies/farm').update({ timeZone: 'UTC' });
  const start = new Date('2026-10-02T05:00:00Z');
  await runScheduledDailySupervisor({ db, now: start });
  let fail = true, calls = 0;
  const readers = { getCompanyInventoryForecasts: async () => { calls++; if (fail) throw new Error('temporary failure'); return []; } };
  assert.equal((await runScheduledDailySupervisor({ db, now: new Date('2026-10-02T06:00:00Z'), readers })).failedCount, 1);
  assert.equal((await runScheduledDailySupervisor({ db, now: new Date('2026-10-02T06:15:00Z'), readers })).processedCount, 0);
  fail = false;
  const evening = new Date('2026-10-02T18:00:00Z');
  assert.equal((await runScheduledDailySupervisor({ db, now: evening, readers })).completedCount, 1);
  assert.equal((await runScheduledDailySupervisor({ db, now: evening, readers })).processedCount, 0);
  assert.equal(calls, 2);
  assert.equal((await db.doc('companies/farm/orsonDailyDelivery/2026-10-02').get()).data()?.status, 'completed');
});

test('local 6AM/6PM slots handle DST, half-hour/quarter-hour offsets, fallback and timezone changes', async () => {
  for (const [zone, after, expected] of [
    ['Asia/Jakarta', '2026-10-01T22:59:59Z', '2026-10-01T23:00:00Z'],
    ['Asia/Kathmandu', '2026-10-01T23:59:59Z', '2026-10-02T00:15:00Z'],
    ['Asia/Kolkata', '2026-10-02T00:00:00Z', '2026-10-02T00:30:00Z'],
    ['Australia/Melbourne', '2026-04-04T18:00:00Z', '2026-04-04T20:00:00Z'],
    ['Australia/Melbourne', '2026-10-03T18:00:00Z', '2026-10-03T19:00:00Z'],
    ['Invalid/Zone', '2026-10-02T05:00:00Z', '2026-10-02T06:00:00Z'],
  ]) assert.equal(new Date(nextDeliverySlot(zone, new Date(after)).nextCheckAt).toISOString(), new Date(expected).toISOString());
  const now = new Date('2026-10-02T05:00:00Z');
  await ensureFarmSchedule(db, 'farm', { timeZone: 'UTC' }, now);
  await ensureFarmSchedule(db, 'farm', { timeZone: 'Asia/Jakarta' }, now, true);
  const slot = (await db.doc('orsonDailySchedules/farm').get()).data();
  assert.equal(slot.timeZone, 'Asia/Jakarta');
  assert.equal(new Date(slot.nextCheckAt).toISOString(), '2026-10-02T11:00:00.000Z');
});

test('source triggers update targeted revisions in meta/revisions without touching the company doc', async () => {
  const revisionsDoc = async () => (await db.doc('companies/farm/meta/revisions').get()).data();
  const revisions = async () => {
    const data = await revisionsDoc();
    return [data.webDataRevision, data.webPondRevision, data.webFinanceRevision, data.webPondChoicesRevision];
  };
  const pondRef = db.doc('companies/farm/ponds/p');
  let before = await pondRef.get();
  await pondRef.set({ pondName: 'P', cycleId: 'c1', createdAt: 1 });
  let after = await pondRef.get();
  const pondEvent = () => handlers.onWebPondChange.run({ params: { companyId: 'farm', pondId: 'p' }, data: { before, after } });
  await pondEvent();
  assert.deepEqual(await revisions(), [1, 1, 0, 1]);
  assert.equal((await db.doc('companies/farm').get()).data().webPondRevision, undefined);
  before = after;
  await pondRef.update({ samplings: [{ mbw: 2 }], updatedAt: 2 });
  after = await pondRef.get();
  await pondEvent();
  assert.deepEqual(await revisions(), [2, 2, 0, 1]);
  before = after;
  await pondRef.update({ cycleId: 'c2' });
  after = await pondRef.get();
  await pondEvent();
  assert.deepEqual(await revisions(), [3, 3, 0, 2]);
  for (const [name, collection, id] of [['onWebExpenseChange', 'expenses', 'e'], ['onWebRevenueChange', 'revenues', 'r']]) {
    await put(collection, id, { amount: 10, date: '2026-10-01' });
    await handlers[name].run({ params: { companyId: 'farm', recordId: id } });
  }
  assert.deepEqual(await revisions(), [5, 3, 2, 2]);
  await handlers.onWebHarvestChange.run({ params: { companyId: 'farm', recordId: 'h' } });
  assert.deepEqual(await revisions(), [6, 4, 2, 3]);
  before = after;
  await pondRef.delete();
  after = await pondRef.get();
  await pondEvent();
  assert.deepEqual(await revisions(), [7, 5, 2, 4]);
  // Company member can read meta/revisions, outsider cannot, and client writes are denied.
  const member = env.authenticatedContext('tech').firestore();
  const outsider = env.authenticatedContext('outsider').firestore();
  assert.equal((await getDoc(doc(member, 'companies/farm/meta/revisions'))).data().webPondRevision, 5);
  await assertFails(setDoc(doc(member, 'companies/farm/meta/revisions'), { webPondRevision: 99 }));
  await assertFails(getDoc(doc(outsider, 'companies/farm/meta/revisions')));
});

test('warm dashboard rechecks access and reflects corrected readings, final harvests, and reversals', async () => {
  const date = getFarmDateKey(new Date(), 'Asia/Jakarta');
  const initial = { pondName: 'Warm A', createdAt: 1, initialPopulation: 12_000, initialWeight: 0.5,
    docStart: '2026-09-01', cycleId: 'active', pondCycleId: 'pc', updatedAt: 42,
    samplings: [{ date, mbw: 5, doMorning: '5', phMorning: '8' }] };
  await put('ponds', 'p', initial);
  const overview = async () => (await call('getWebPondOverview')).ponds[0];
  const first = await overview();
  assert.deepEqual(await overview(), first);
  // A corrected source need not bump the date or app-supplied updatedAt.
  await put('ponds', 'p', { ...initial, samplings: [{ date, mbw: 7, doMorning: '3', phMorning: '8' }] });
  const corrected = await overview();
  assert.equal(corrected.webOverview.metrics.mbw, 7);
  assert.equal(corrected.webOverview.metrics.dissolvedOxygen, 3);
  await put('harvestRecords', 'h', { date, cycleId: 'active',
    ponds: [{ pondId: 'old', pondCycleId: 'pc', harvestType: 'final' }] });
  assert.deepEqual((await overview()).finalHarvestDates, [date]);
  await db.doc('companies/farm/harvestRecords/h').update({ voided: true });
  assert.deepEqual((await overview()).finalHarvestDates, []);
  assert.equal((await call('getWebPondOverview', {}, 'tech')).ponds[0].webOverview.metrics.mbw, 7);
  await db.doc('users/tech').update({ permissionOverrides: { viewFarm: false } });
  await assert.rejects(call('getWebPondOverview', {}, 'tech'), { code: 'permission-denied' });
  await assert.rejects(call('getWebPondOverview', {}, 'outsider'), { code: 'permission-denied' });
  await db.doc('users/owner').update({ founderAccessSuspended: true });
  await assert.rejects(overview(), { code: 'permission-denied' });
});
