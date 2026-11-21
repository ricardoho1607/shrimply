'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { assertCurrentAccess } = require('./guardedCallable');

const database = get => ({ collection: () => ({ doc: () => ({ get }) }) });

test('an early profile failure is handled while the identity lookup is pending', async () => {
  const unavailable = new Error('profile unavailable');
  const auth = { getUser: async () => {
    await new Promise(resolve => setImmediate(resolve));
    return { uid: 'user' };
  } };
  const request = { auth: { uid: 'user' } };
  await assert.rejects(assertCurrentAccess(auth, database(async () => { throw unavailable; }), request), unavailable);
  assert.equal(request._guardedAccess, undefined);
});

test('only a current, authorized account receives reusable access data', async () => {
  const identity = { uid: 'user', emailVerified: true };
  const userSnap = { data: () => ({ founderSessionValidAfter: 100 }) };
  const db = database(async () => userSnap);
  const auth = { getUser: async () => identity };
  const request = { auth: { uid: 'user', token: { auth_time: 101 } } };
  await assertCurrentAccess(auth, db, request);
  assert.deepEqual(request._guardedAccess, { uid: 'user', identity, userSnap });

  const revoked = { auth: { uid: 'user', token: { auth_time: 100 } } };
  await assert.rejects(assertCurrentAccess(auth, db, revoked), { code: 'unauthenticated' });
  assert.equal(revoked._guardedAccess, undefined);
});
