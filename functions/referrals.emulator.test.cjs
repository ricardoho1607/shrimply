'use strict';

const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { initializeTestEnvironment, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc } = require('firebase/firestore');
const { readFileSync } = require('node:fs');
const admin = require('./firebaseAdmin');
const billing = require('./billing');
const referrals = require('./referrals');

const projectId = 'demo-shrimply-referrals';
const key = 'Mid-server-local-fixture';
const auth = uid => ({ uid, token: uid === 'founder'
  ? { email: 'ricardofransiskusho@gmail.com', platformOwner: true } : {} });
const run = (name, uid, data) => referrals[name].run({ auth: auth(uid), data });
const dashboard = (uid, data = {}) => run('getReferralDashboard', uid, data);
const bank = { bank: 'Test Bank', holder: 'Sample Holder', number: '00123456789', amount: 100000 };
const request = (data = bank) => run('requestReferralPayout', 'partner', data);
const manage = (id, action, note) => run('manageReferralPayout', 'founder', { id, action, note });
let app, db, env, code, status;
const charges = new Map();
const identities = new Map();
before(async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST || '', /^(localhost|127\.0\.0\.1):\d+$/);
  process.env.GCLOUD_PROJECT = projectId;
  process.env.MIDTRANS_SERVER_KEY = key;
  process.env.MIDTRANS_IS_PRODUCTION = 'true';
  app = initializeApp({ projectId });
  db = admin.firestore();
  env = await initializeTestEnvironment({ projectId, firestore: {
    rules: readFileSync(require('node:path').join(__dirname, '../firestore.rules'), 'utf8'),
  } });
  mock.method(admin, 'auth', () => ({ getUser: async uid => ({ uid, disabled: false, emailVerified: true, email: uid + "@example.invalid", ...identities.get(uid) }) }));
  const originalFetch = global.fetch;
  mock.method(global, 'fetch', async (url, options) => {
    if (String(url).startsWith('http://127.0.0.1:') || String(url).startsWith('http://localhost:')) return originalFetch(url, options);
    if (url.includes('/snap/')) {
      const { transaction_details, item_details } = JSON.parse(options.body);
      assert.equal(transaction_details.gross_amount, item_details[0].price);
      charges.set(transaction_details.order_id, transaction_details.gross_amount);
      return { ok: true, json: async () => ({ token: 'test', redirect_url: 'https://example.invalid' }) };
    }
    assert.match(url, /\/status$/);
    return { ok: true, json: async () => status };
  });
});
after(async () => { mock.restoreAll(); await env?.cleanup(); if (app) await deleteApp(app); });
beforeEach(async () => {
  identities.clear();
  await env.clearFirestore();
  await db.doc('companies/farm').set({ ownerId: 'owner', teamMembers: ['owner', 'staff'], companyName: 'Private Farm' });
  await db.doc('users/owner').set({ companyId: 'farm', role: 'owner' });
  code = (await dashboard('partner')).summary.code;
});

async function checkout(referralCode, interval = 'cycle', planId = 'plus', expectedAmount) {
  return (await billing.createMidtransPlanPayment.run({ auth: auth('owner'),
    data: { companyId: 'farm', planId, interval, referralCode, amount: 1, expectedAmount, discountMonths: 99 } })).orderId;
}
async function notify(id, state = 'settlement', extra = {}) {
  const body = { order_id: id, gross_amount: charges.get(id).toFixed(2), status_code: '200', currency: 'IDR' };
  body.signature_key = createHash('sha512').update(id + '200' + body.gross_amount + key).digest('hex');
  status = { ...body, transaction_status: state, ...extra };
  let result;
  const res = { status(n) { result = n; return this; }, send() {}, json() {} };
  await billing.midtransBillingWebhook({ method: 'POST', body }, res);
  assert.equal(result, 200);
}
async function clearHold(id) {
  await db.doc('referralEarnings/' + id).update({ createdAt: Date.now() - 31 * 86400000 });
}
async function ready() {
  const id = await checkout(code);
  await notify(id);
  await clearHold(id);
  return id;
}

test('codes are stable and private. Owners, staff, invalid codes and non-founder reads are blocked', async () => {
  assert.equal((await dashboard('partner')).summary.code, code);
  await assert.rejects(dashboard('partner', { founder: true }), { code: 'permission-denied' });
  await assert.rejects(referrals.getReferralDashboard.run({ data: {} }), { code: 'unauthenticated' });
  for (const uid of ['owner', 'staff']) await assert.rejects(checkout((await dashboard(uid)).summary.code), { code: 'failed-precondition' });
  await assert.rejects(checkout('not/a/code'), { code: 'invalid-argument' });
  const client = env.authenticatedContext('partner').firestore();
  for (const path of ['referralAccounts/partner', 'referralCodes/' + code, 'referralLinks/farm', 'referralInvites/partner', 'referralBankDetails/test', 'referralPayouts/test', 'referralEarnings/test']) {
    await assertFails(getDoc(doc(client, path)));
    await assertFails(setDoc(doc(client, path), { earned: 1000000 }));
  }
});

test('only the first activation links a company, conflicting discounts are flagged and renewals earn on actual payments', async () => {
  const first = await checkout(code.toLowerCase());
  const other = await checkout((await dashboard('other')).summary.code);
  await notify(first, 'pending');
  assert.equal((await dashboard('partner')).summary.earned, 0);
  await notify(first, 'capture', { fraud_status: 'accept' });
  await notify(first);
  await notify(other);
  assert.equal(charges.get(first), 400000);
  assert.equal((await db.doc('billingOrders/' + other).get()).data().activationSkipped, 'referral-conflict');
  const next = await checkout();
  assert.equal(charges.get(next), 500000);
  await notify(next);
  await notify(await checkout());
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  const personal = await dashboard('partner');
  assert.equal(personal.summary.companies, 1);
  assert.equal(personal.summary.earned, 350000);
  assert.equal(personal.rows.length, 3);
  assert.equal(new Set(personal.rows.map(row => row.alias)).size, 1);
  assert.equal(personal.rows[0].companyName, undefined);
  assert.equal(personal.rows[0].companyId, undefined);
  assert.equal((await dashboard('other', { code })).rows.length, 0);
  assert.equal((await dashboard('founder', { founder: true })).rows[0].companyName, 'Private Farm');
  assert.equal((await db.doc('companies/farm/billingPayments/' + first).get()).data().referral, undefined);
});

test('an earlier uncoded activation closes eligibility even for an already open checkout', async () => {
  const stale = await checkout(code);
  await notify(await checkout());
  await notify(stale);
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  assert.equal((await dashboard('partner')).summary.earned, 0);
});

test('sandbox and lifetime review do not generate commissions', async () => {
  const id = await checkout(code);
  await db.doc('billingOrders/' + id).update({ environment: 'sandbox' });
  await notify(id);
  assert.equal((await dashboard('partner')).summary.earned, 0);
  const legacy = await checkout(code);
  await db.doc('companies/farm/subscriptionGrants/current').set({ kind: 'lifetime', status: 'active' });
  await notify(legacy);
  assert.equal((await db.doc('billingOrders/' + legacy).get()).data().requiresRefundReview, true);
  assert.equal((await dashboard('partner')).summary.earned, 0);
});

test('30 days, full available balance and minimum are enforced, including cumulative partial refunds', async () => {
  const id = await checkout(code);
  await notify(id);
  assert.equal((await dashboard('partner')).summary.held, 100000);
  await assert.rejects(request(), { code: 'failed-precondition' });
  await clearHold(id);
  await assert.rejects(request({ ...bank, number: 'invalid' }), { code: 'invalid-argument' });
  await assert.rejects(request({ ...bank, amount: 100001 }), { code: 'failed-precondition' });
  for (const refund_amount of [100000, 100000, 50000]) await notify(id, 'partial_refund', { refund_amount });
  assert.equal((await dashboard('partner')).summary.available, 75000);
  await assert.rejects(request({ ...bank, amount: 75000 }), { code: 'failed-precondition' });
  await notify(id, 'refund');
  await notify(id);
  assert.equal((await dashboard('partner')).summary.earned, 0);
});

test('simultaneous requests reserve once, founder approves then records one manual payment and removes private bank details', async () => {
  const order = await ready();
  const attempts = await Promise.allSettled([request(), request()]);
  assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1);
  const { id } = attempts.find(r => r.status === 'fulfilled').value;
  assert.equal((await dashboard('partner')).summary.available, 0);
  await assert.rejects(run('manageReferralPayout', 'partner', { id, action: 'approve' }), { code: 'permission-denied' });
  await assert.rejects(manage(id, 'details'), { code: 'failed-precondition' });
  await assert.rejects(manage(id, 'paid', 'ref'), { code: 'failed-precondition' });
  await manage(id, 'approve');
  const open = await dashboard('founder', { founder: true, view: 'open' });
  assert.equal(open.rows[0].status, 'approved');
  assert.ok(!JSON.stringify(open).includes(bank.number));
  assert.equal((await manage(id, 'details')).number, bank.number);
  await manage(id, 'paid', 'ref');
  await assert.rejects(manage(id, 'paid', 'ref'), { code: 'failed-precondition' });
  assert.equal((await db.doc('referralBankDetails/' + id).get()).exists, false);
  assert.equal((await dashboard('partner')).summary.paid, 100000);
  await notify(order, 'chargeback');
  assert.equal((await dashboard('partner')).summary.available, -100000);
  assert.equal((await db.collection('adminAuditEvents').get()).size, 3);
});

test('refund during review blocks transfer and rejection releases the adjusted balance', async () => {
  const order = await ready();
  const { id } = await request();
  await manage(id, 'approve');
  await notify(order, 'partial_refund', { refund_amount: '100000.00' });
  await assert.rejects(manage(id, 'details'), { code: 'failed-precondition' });
  await assert.rejects(manage(id, 'paid', 'ref'), { code: 'failed-precondition' });
  await manage(id, 'reject', 'Payment adjusted');
  assert.equal((await dashboard('partner')).summary.available, 75000);
  assert.equal((await db.doc('referralBankDetails/' + id).get()).exists, false);
  await assert.rejects(request({ ...bank, amount: 75000 }), { code: 'failed-precondition' });
  const renewal = await checkout();
  await notify(renewal);
  await clearHold(renewal);
  await request({ ...bank, amount: 200000 });
});

test('older production subscriptions stay excluded after expiry and on a new checkout', async () => {
  await db.doc('companies/farm/billing/current').set({ latestOrderId: 'old-order', status: 'expired', planId: 'free' });
  await db.doc('billingOrders/old-order').set({ environment: 'production' });
  const summary = await billing.getCompanyBillingSummary.run({ auth: auth('owner'), data: { companyId: 'farm' } });
  assert.equal(summary.canUseReferral, false);
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  await notify(await checkout());
  assert.equal((await dashboard('partner')).summary.earned, 0);
});

test('native summary returns only the current user’s code, minimum and balances after a web request', async () => {
  await ready();
  await request();
  assert.deepEqual(await dashboard('partner', { view: 'summary', uid: 'other' }), {
    summary: { code, companies: 1, earned: 100000, held: 0, available: 0, reserved: 100000, paid: 0 },
    minimum: 100000,
  });
  const other = await dashboard('other', { view: 'summary', uid: 'partner', code });
  assert.notEqual(other.summary.code, code);
  assert.equal(other.summary.earned, 0);
  assert.equal(other.summary.reserved, 0);
});


const save = (invitation, recipient = 'owner') => run('saveReferralInvite', 'owner', { code: invitation, recipient });
const offer = async () => billing.getCompanyBillingSummary.run({ auth: auth('owner'), data: { companyId: 'farm' } });

test('signup invitation survives setup, cannot be planted on another user or silently replaced, and needs no retyping', async () => {
  await db.doc('users/owner').delete();
  await assert.rejects(save(code, 'other'), { code: 'permission-denied' });
  await assert.rejects(save((await dashboard('owner')).summary.code), { code: 'invalid-argument' });
  await assert.rejects(save('FFFFFFFFFF'), { code: 'invalid-argument' });
  await save(code.toLowerCase());
  assert.equal((await save((await dashboard('other')).summary.code)).code, code);
  await db.doc('users/owner').set({ role: 'owner', companyId: 'farm' });
  assert.equal((await offer()).savedCode, code);
  const order = await checkout();
  assert.equal(charges.get(order), 400000);
  await notify(order);
  assert.equal((await dashboard('partner')).summary.earned, 100000);
  assert.equal((await offer()).canUseReferral, false);
  assert.equal((await offer()).savedCode, undefined);
  assert.equal(charges.get(await checkout()), 500000);
});

test('team technician can invite before joining and earn after joining. Managers and owners cannot', async () => {
  await save(code);
  await db.doc('companies/farm').update({ teamMembers: ['owner', 'staff', 'partner'] });
  await db.doc('users/partner').set({ role: 'manager', companyId: 'farm' });
  assert.equal((await offer()).savedCode, '');
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  await db.doc('users/partner').update({ role: 'technician' });
  assert.equal((await offer()).savedCode, code);
  const order = await ready();
  await request();
  const founder = await dashboard('founder', { founder: true });
  assert.equal(founder.rows[0].sameTeam, true);
  assert.equal(founder.rows[0].ownerId, 'owner');
  assert.equal((await dashboard('partner')).rows[0].ownerId, undefined);
  assert.equal((await dashboard('founder', { founder: true, view: 'open' })).rows[0].hasTeamEarnings, true);
  assert.equal((await dashboard('partner', { view: 'payouts' })).rows[0].hasTeamEarnings, undefined);
  assert.equal(charges.get(order), 400000);
  await notify(await checkout());
  assert.equal((await dashboard('partner')).summary.earned, 225000);
  await db.doc('users/partner').update({ role: 'co-owner' });
  await notify(await checkout());
  assert.equal((await dashboard('partner')).summary.earned, 225000);
});

test('four monthly discounts only, with server totals, retries, overlapping orders and a plan switch', async () => {
  await assert.rejects(checkout(code, 'monthly', 'plus', 1), { code: 'failed-precondition' });
  const stale = await checkout(code, 'monthly');
  for (let i = 0; i < 5; i++) {
    const id = await checkout(i ? undefined : code, 'monthly', i === 1 ? 'pro' : 'plus');
    assert.equal(charges.get(id), [120000, 360000, 120000, 120000, 150000][i]);
    await notify(id);
    await notify(id);
    assert.equal((await offer()).discountMonths, Math.max(3 - i, 0));
  }
  await notify(stale);
  const held = (await db.doc('billingOrders/' + stale).get()).data();
  assert.equal(held.requiresRefundReview, true);
  assert.equal(held.activatedAt, undefined);
  const summary = await dashboard('partner');
  assert.equal(summary.rows.length, 5);
  assert.equal(summary.summary.earned, 217500);
});

test('annual prices discount only eligible months even when switching from monthly', async () => {
  assert.equal(charges.get(await checkout(code, 'annual')), 1400000);
  assert.equal(charges.get(await checkout(code, 'annual', 'pro')), 4200000);
  await notify(await checkout(code, 'monthly'));
  const annual = await checkout(undefined, 'annual');
  assert.equal(charges.get(annual), 1425000);
  await notify(annual);
  assert.equal(charges.get(await checkout(undefined, 'annual')), 1500000);
  assert.equal((await dashboard('partner')).summary.earned, 386250);
});

test('owner may explicitly remove a suggestion. A forged discount or late referral fails', async () => {
  await save(code);
  const full = await checkout('');
  assert.equal(charges.get(full), 500000);
  await notify(full);
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  assert.equal((await dashboard('partner')).summary.earned, 0);
});

test('same verified Gmail mailbox on two signups cannot earn a self-referral, even when the second account joins as technician', async () => {
  identities.set('owner', { email: 'sample.farm@gmail.com' });
  identities.set('partner', { email: 'samplefarm+staff@gmail.com' });
  await db.doc('companies/farm').update({ teamMembers: ['owner', 'partner'] });
  await db.doc('users/partner').set({ role: 'technician', companyId: 'farm' });
  await assert.rejects(save(code), { code: 'invalid-argument' });
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  assert.equal((await offer()).savedCode, '');
  assert.equal(charges.get(await checkout()), 500000);
});

test('a disabled or suspended referrer cannot start a discounted checkout', async () => {
  identities.set('partner', { disabled: true });
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
  identities.delete('partner');
  await db.doc('users/partner').set({ founderAccessSuspended: true });
  await assert.rejects(checkout(code), { code: 'failed-precondition' });
});

test('an unverified account cannot submit a payout', async () => {
  await ready();
  identities.set('partner', { emailVerified: false });
  await assert.rejects(request(), { code: 'failed-precondition' });
});

test('disabling an account after checkout prevents settlement credit and future use of its link', async () => {
  const id = await checkout(code);
  identities.set('partner', { disabled: true });
  await notify(id);
  assert.equal((await dashboard('founder', { founder: true })).summary.earned, 0);
  assert.equal((await db.doc('billingOrders/' + id).get()).data().requiresRefundReview, true);
  await assert.rejects(save(code), { code: 'invalid-argument' });
});

test('a disabled partner cannot earn on renewals. Existing subscribers keep their promised price', async () => {
  await notify(await checkout(code, 'monthly'));
  identities.set('partner', { disabled: true });
  const renewal = await checkout(undefined, 'monthly');
  assert.equal(charges.get(renewal), 120000);
  await notify(renewal);
  assert.equal((await offer()).discountMonths, 2);
  assert.equal((await dashboard('founder', { founder: true })).summary.earned, 30000);
});
