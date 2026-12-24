'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { before, after, beforeEach, test } = require('node:test');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, collection, setDoc, updateDoc, getDocs, deleteDoc, FieldPath } = require('firebase/firestore');

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  test('pond inbox requires local demo Firestore', { skip: 'Run via firebase emulators:exec --only firestore.' }, () => {});
} else {
  const projectId = 'demo-shrimply-pond-inbox';
  let app, db, env, trigger, pond, inbox;
  const params = { companyId: 'farm', pondId: 'p1' };
  const date = new Date().toISOString().slice(0, 10);
  const entry = value => ({ id: 'sample', date, doMorning: value });
  const pathToAlerts = 'companies/farm/pondAlerts';
  const farm = { ownerId: 'owner', teamMembers: ['owner', 'tech', 'buyer', 'blocked', 'moved', 'suspended'],
    businessSize: 'small', farmType: 'shrimp', timeZone: 'UTC' };
  const client = uid => env.authenticatedContext(uid).firestore();
  const alertRef = uid => doc(client(uid), pathToAlerts, 'p1');
  const list = uid => getDocs(collection(client(uid), pathToAlerts));
  const event = (before, after) => ({ params, data: { before: { data: () => before }, after: { data: () => after } } });
  async function record(value) {
    const before = (await pond.get()).data();
    const after = { ...before, samplings: [entry(value)] };
    // Deliberately spoofed ids in a record cannot change the target farm or pond.
    await pond.set(after);
    return event(before, after);
  }
  before(async () => {
    assert.match(process.env.FIRESTORE_EMULATOR_HOST, /^(localhost|127\.0\.0\.1):\d+$/);
    process.env.GCLOUD_PROJECT = projectId;
    app = initializeApp({ projectId });
    db = getFirestore(app);
    trigger = require('./pondInbox').onPondInboxChange;
    env = await initializeTestEnvironment({ projectId, firestore: {
      rules: fs.readFileSync(path.resolve(__dirname, '../firestore.rules'), 'utf8'),
    } });
  });
  after(async () => { await env?.cleanup(); if (app) await deleteApp(app); });
  beforeEach(async () => {
    await env.clearFirestore();
    pond = db.doc('companies/farm/ponds/p1');
    inbox = db.doc(pathToAlerts + '/p1');
    await db.doc('companies/farm').set(farm);
    await pond.set({ pondName: 'South', id: 'fake', companyId: 'other', pondCycleId: 'cycle', initialPopulation: 40000 });
    for (const uid of [...farm.teamMembers, 'outsider']) {
      await db.doc('users/' + uid).set({ companyId: uid === 'moved' ? 'elsewhere' : 'farm',
        role: ['owner', 'buyer'].includes(uid) ? uid : 'technician',
        founderAccessSuspended: uid === 'suspended', permissionOverrides: { viewFarm: uid !== 'blocked' } });
    }
  });

  test('actual function: concurrent sync, read, escalation, out-of-order event, recovery and deletion', async () => {
    const original = await record(4.1);
    await Promise.all([trigger.run(original), trigger.run(original)]);
    const first = (await inbox.get()).data();
    assert.equal(Object.keys(first.items).length, 1);
    const [id] = Object.keys(first.items);
    const ref = alertRef('tech');
    await assertSucceeds(updateDoc(ref, new FieldPath('receipts', 'tech', id), 'read'));
    const afterRead = await inbox.get();
    await trigger.run(original);
    assert.equal((await inbox.get()).updateTime.isEqual(afterRead.updateTime), true);
    await trigger.run(await record(2.7));
    const next = (await inbox.get()).data();
    assert.notEqual(Object.keys(next.items)[0], id);
    assert.equal(Object.values(next.items)[0].warning.severity, 'critical');
    assert.deepEqual(next.receipts, {});
    await assertFails(updateDoc(ref, new FieldPath('receipts', 'tech', id), 'read'));
    await trigger.run(original);
    assert.deepEqual((await inbox.get()).data(), next);
    await trigger.run(await record(5.8));
    assert.equal((await inbox.get()).exists, false);
    await trigger.run(await record(4.1));
    assert.notEqual(Object.keys((await inbox.get()).data().items)[0], id);
    assert.equal((await db.collection('notifications').get()).empty, true);
    assert.equal((await db.collection('companies/other/pondAlerts').get()).empty, true);
    await pond.delete();
    await trigger.run(event(original.data.after.data(), undefined));
    assert.equal((await inbox.get()).exists, false);
  });

  test('farm-only collection queries, suspended/other users denied, receipts isolated and evidence immutable', async () => {
    await trigger.run(await record(3));
    for (const uid of ['tech', 'owner']) assert.equal((await assertSucceeds(list(uid))).size, 1);
    for (const uid of ['moved', 'outsider', 'blocked', 'buyer', 'suspended']) await assertFails(list(uid));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), pathToAlerts)));
    const [id] = Object.keys((await inbox.get()).data().items);
    const ref = alertRef('tech');
    await assertFails(setDoc(doc(client('tech'), pathToAlerts, 'fake'), { items: {} }));
    await assertFails(deleteDoc(ref));
    await assertFails(updateDoc(ref, { pondName: 'wrong' }));
    await assertFails(updateDoc(ref, new FieldPath('items', id, 'active'), false));
    await assertFails(updateDoc(ref, new FieldPath('receipts', 'owner', id), 'read'));
    await assertFails(updateDoc(ref, new FieldPath('receipts', 'tech', id), 'anything'));
    await assertSucceeds(updateDoc(ref, new FieldPath('receipts', 'tech', id), 'dismissed'));
    assert.deepEqual((await inbox.get()).data().receipts, { tech: { [id]: 'dismissed' } });
    for (const patch of [{ businessSize: 'enterprise' }, { farmType: 'buyer' }]) {
      await db.doc('companies/farm').set({ ...farm, ...patch });
      await assertFails(list('owner'));
      await assertFails(updateDoc(ref, new FieldPath('receipts', 'tech', id), 'read'));
    }
    await trigger.run(await record(2));
    assert.equal((await inbox.get()).exists, false);
  });
}
