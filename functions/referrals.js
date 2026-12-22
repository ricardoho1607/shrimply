'use strict';

const { HttpsError } = require('firebase-functions/v2/https');
const { AggregateField } = require('firebase-admin/firestore');
const admin = require('./firebaseAdmin');
const { onCall } = require('./shared/guardedCallable');
const { assertFounder } = require('./shared/founderAccess');
const { accountRef, ensureAccount, saveInvite } = require('./shared/referralLedger');
const { enforceFixedWindowLimits } = require('./abuseProtection');

const HOLD = 30 * 86400000;
const MINIMUM = 100000;
const PAGE_SIZE = 25;
const openStates = ['requested', 'approved'];
const invalid = message => { throw new HttpsError('invalid-argument', message); };
const conflict = message => { throw new HttpsError('failed-precondition', message); };
const clean = value => typeof value === 'string' ? value.trim() : '';

async function signedIn(request, db) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in to view referrals.');
  await enforceFixedWindowLimits({ db, admin, limits: [
    { namespace: 'referrals', scope: uid, limit: 60, windowMs: 60000 },
  ] });
  return uid;
}

// Read the account and its still-held payments in one snapshot. A refund after
// payout becomes a negative balance that future cleared commissions offset.
async function balance(db, tx, uid) {
  const ref = accountRef(db, uid);
  const account = (await tx.get(ref)).data();
  if (!account) conflict('Open your referral dashboard first.');
  const pending = await tx.get(db.collection('referralEarnings').where('uid', '==', uid)
    .where('createdAt', '>', Date.now() - HOLD).orderBy('createdAt', 'desc'));
  const held = pending.docs.reduce((sum, doc) => sum + doc.data().commission, 0);
  return { ...account, held, available: account.earned - account.paid - account.reserved - held };
}

async function page(collection, query, cursor, serialize) {
  if (cursor) {
    if (typeof cursor !== 'string' || cursor.includes('/') || cursor.length > 160) invalid('Invalid page.');
    const last = await collection.doc(cursor).get();
    if (!last.exists) conflict('Refresh the list.');
    query = query.startAfter(last);
  }
  const { docs } = await query.limit(PAGE_SIZE + 1).get();
  return { rows: docs.slice(0, PAGE_SIZE).map(serialize), next: docs.length > PAGE_SIZE ? docs[PAGE_SIZE - 1].id : null };
}

exports.saveReferralInvite = onCall(async request => {
  const db = admin.firestore();
  const uid = await signedIn(request, db);
  if (request.data?.recipient !== uid) throw new HttpsError('permission-denied', 'Sign in again to save the invitation.');
  // Only the signup session may establish an unpaid referral. Existing
  // accounts can still save a discount for their first company checkout.
  const created = Date.parse(request._guardedAccess.identity.metadata?.creationTime);
  const signedInAt = request.auth.token?.auth_time * 1000;
  // Auth reports sign-in in whole seconds. Allow for token issuance skew.
  const signup = request.data?.signup === true && Math.abs(signedInAt - created) <= 5000;
  return saveInvite(db, uid, request.data?.code, signup);
});

exports.getReferralDashboard = onCall(async request => {
  const db = admin.firestore();
  const self = await signedIn(request, db);
  const { founder = false, code, view = 'earnings', cursor } = request.data || {};
  let uid = self;
  if (founder) {
    assertFounder(request, 'review referrals');
    uid = null;
    if (code) {
      if (!/^[A-F0-9]{10}$/.test(clean(code))) invalid('Check the code.');
      uid = (await db.collection('referralCodes').doc(clean(code)).get()).data()?.uid;
      if (!uid) invalid('Code not found.');
    }
  } else {
    await ensureAccount(db, self);
  }
  const accounts = db.collection('referralAccounts');
  let summary;
  if (uid) {
    summary = await db.runTransaction(tx => balance(db, tx, uid), { readOnly: true });
  } else {
    const totals = await accounts.aggregate({
      companies: AggregateField.sum('companies'), earned: AggregateField.sum('earned'),
      reserved: AggregateField.sum('reserved'), paid: AggregateField.sum('paid'),
    }).get();
    summary = totals.data();
  }
  // The native screen only needs the signed-in user's code and balances.
  if (view === 'summary' && !founder) {
    const { code, companies, earned, held, available, reserved, paid } = summary;
    return { summary: { code, companies, earned, held, available, reserved, paid }, minimum: MINIMUM };
  }
  let result;
  if (view === 'accounts' && founder && !uid) {
    result = await page(accounts, accounts.orderBy('createdAt', 'desc'), cursor,
      doc => ({ ...doc.data(), id: doc.id }));
  } else if (view === 'earnings') {
    const entries = db.collection('referralEarnings');
    const query = uid ? entries.where('uid', '==', uid) : entries;
    result = await page(entries, query.orderBy('createdAt', 'desc'), cursor, doc => {
      const { companyName, companyId, ownerId, sameTeam, uid: referrer, ...entry } = doc.data();
      return { ...entry, id: doc.id, availableAt: entry.createdAt + HOLD,
        ...(founder ? { companyName, companyId, ownerId: ownerId || null, sameTeam: !!sameTeam, uid: referrer } : {}) };
    });
  } else if (view === 'payouts' || (view === 'open' && founder && !uid)) {
    const payouts = db.collection('referralPayouts');
    const query = uid ? payouts.where('uid', '==', uid)
      : view === 'open' ? payouts.where('status', 'in', openStates) : payouts;
    result = await page(payouts, query.orderBy('createdAt', 'desc'), cursor, doc => {
      const { approvedBy, closedBy, hasTeamEarnings, uid: referrer, ...entry } = doc.data();
      return { ...entry, id: doc.id, ...(founder ? { uid: referrer, hasTeamEarnings: !!hasTeamEarnings, approvedBy: approvedBy || null, closedBy: closedBy || null } : {}) };
    });
  } else invalid('Choose a referral view.');
  return { summary, ...result, minimum: MINIMUM, now: Date.now() };
});

exports.requestReferralPayout = onCall(async request => {
  const db = admin.firestore();
  const uid = await signedIn(request, db);
  if (!request._guardedAccess.identity.emailVerified) conflict('Verify your email before requesting a payout.');
  const bank = clean(request.data?.bank);
  const holder = clean(request.data?.holder);
  const number = clean(request.data?.number).replace(/[ -]/g, '');
  if (!/^[0-9]{6,30}$/.test(number) || !bank || bank.length > 80 || !holder || holder.length > 120 ||
      /[\r\n\t]/.test(bank + holder)) invalid('Check the bank, account holder and account number.');
  const payout = db.collection('referralPayouts').doc();
  return db.runTransaction(async tx => {
    const account = await balance(db, tx, uid);
    if (account.openId) conflict('You already have an open payout.');
    const amount = account.available;
    if (amount < MINIMUM || request.data?.amount !== amount) conflict('Your available balance changed. Refresh and try again.');
    tx.create(payout, {
      uid, code: account.code, hasTeamEarnings: !!account.hasTeamEarnings, amount, bank, last4: number.slice(-4), status: 'requested', createdAt: Date.now(),
    });
    tx.create(db.collection('referralBankDetails').doc(payout.id), { bank, holder, number });
    tx.update(accountRef(db, uid), { reserved: amount, openId: payout.id });
    return { id: payout.id };
  });
});

exports.manageReferralPayout = onCall(async request => {
  const actor = assertFounder(request, 'manage referral payments');
  const db = admin.firestore();
  const { id, action } = request.data || {};
  const note = clean(request.data?.note);
  if (typeof id !== 'string' || !/^[a-zA-Z0-9]{20}$/.test(id) ||
      !['approve', 'details', 'reject', 'paid'].includes(action)) invalid('Invalid request.');
  if (['reject', 'paid'].includes(action) && (!note || note.length > 120)) invalid('Provide a reason or transfer reference.');
  const payout = db.collection('referralPayouts').doc(id);
  const details = db.collection('referralBankDetails').doc(id);
  return db.runTransaction(async tx => {
    const record = (await tx.get(payout)).data();
    if (!record || !openStates.includes(record.status)) conflict('This request is no longer open.');
    const { uid, amount, status } = record;
    const account = await balance(db, tx, uid);
    if (account.openId !== id || account.reserved !== amount) conflict('Refresh the request.');
    if (action !== 'reject' && account.available < 0) conflict('A refund reduced the balance. Reject this request and ask for a new one.');
    const now = Date.now();
    let result = { id };
    if (action === 'approve') {
      if (status !== 'requested') conflict('Already approved.');
      tx.update(payout, { status: 'approved', approvedAt: now, approvedBy: actor });
    } else if (action === 'details') {
      if (status !== 'approved') conflict('Approve the request before viewing bank details.');
      result = (await tx.get(details)).data();
      if (!result) conflict('Bank details unavailable.');
    } else {
      const paid = action === 'paid';
      if (paid && status !== 'approved') conflict('Approve the request before recording a transfer.');
      tx.update(payout, { status: paid ? 'paid' : 'rejected', note, closedAt: now, closedBy: actor });
      tx.update(accountRef(db, uid), { reserved: 0, openId: null, paid: account.paid + (paid ? amount : 0) });
      tx.delete(details);
    }
    tx.create(db.collection('adminAuditEvents').doc(), {
      action: 'referral.payout.' + action, actorId: actor, targetId: uid,
      timestamp: admin.firestore.FieldValue.serverTimestamp(), metadata: { payoutId: id, amount },
    });
    return result;
  });
});
