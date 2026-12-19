'use strict';

const crypto = require('node:crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const admin = require('../firebaseAdmin');
const { enforceFixedWindowLimits } = require('../abuseProtection');

const accountRef = (db, uid) => db.collection('referralAccounts').doc(uid);
const codeRef = (db, code) => db.collection('referralCodes').doc(code);
const linkRef = (db, companyId) => db.collection('referralLinks').doc(companyId);
const isOwnCompany = (uid, company) => uid === company.ownerId ||
  (Array.isArray(company.teamMembers) && company.teamMembers.includes(uid));
const billingRef = (db, companyId) => db.collection('companies').doc(companyId).collection('billing').doc('current');
async function canRefer(db, companyId, tx) {
  const ref = billingRef(db, companyId);
  const current = (await (tx ? tx.get(ref) : ref.get())).data();
  if (!current?.latestOrderId) return true;
  // A historic sandbox order is not a paying customer. Older production
  // records predate the explicit marker and must still be excluded.
  if (current.hasPaidSubscription) return false;
  const last = db.collection('billingOrders').doc(current.latestOrderId);
  return (await (tx ? tx.get(last) : last.get())).data()?.environment === 'sandbox';
}
const commission = amount => Math.floor(amount / 4);

async function ensureAccount(db, uid) {
  const account = accountRef(db, uid);
  return db.runTransaction(async tx => {
    const current = await tx.get(account);
    if (current.exists) return current.data();
    let code;
    do {
      code = crypto.randomBytes(5).toString('hex').toUpperCase();
    } while ((await tx.get(codeRef(db, code))).exists);
    const data = { uid, code, createdAt: Date.now(), earned: 0, paid: 0, companies: 0, reserved: 0 };
    tx.create(codeRef(db, code), { uid });
    tx.create(account, data);
    return data;
  });
}

async function checkoutReferral(db, company, value) {
  if (value == null || value === '') return null;
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^[A-F0-9]{10}$/.test(code)) throw new HttpsError('invalid-argument', 'Check the referral code.', { field: 'referralCode' });
  await enforceFixedWindowLimits({ db, admin, limits: [
    { namespace: 'referralLookup', scope: company.ownerId, limit: 15, windowMs: 60000 },
  ] });
  const [entry, eligible] = await Promise.all([codeRef(db, code).get(), canRefer(db, company.id)]);
  if (!entry.exists || isOwnCompany(entry.data().uid, company) || !eligible) {
    throw new HttpsError('failed-precondition', 'This referral code cannot be used for this company.', { field: 'referralCode' });
  }
  return { code, uid: entry.data().uid };
}

// Called inside the same transaction as subscription activation. Only the
// server-owned order contains attribution. The company payment copy stays private
// to billing and never includes the referrer's identity.
async function applyReferralPayment({ db, tx, order, company, body, activating }) {
  if (order.environment !== 'production') return;
  const orderId = body.order_id;
  const earningRef = db.collection('referralEarnings').doc(orderId);
  if (!activating) {
    if (!order.activatedAt || !['refund', 'partial_refund', 'chargeback', 'partial_chargeback', 'cancel', 'deny'].includes(body.transaction_status)) return;
    const entry = (await tx.get(earningRef)).data();
    if (!entry) return;
    const partial = body.transaction_status.startsWith('partial_');
    const refunded = partial ? Number(body.refund_amount) : entry.amount;
    // Midtrans reports cumulative refunds. Duplicate or older callbacks cannot
    // restore earnings. A missing partial amount needs review before payout.
    const review = partial && (!Number.isSafeInteger(refunded) || refunded <= 0 || refunded > entry.amount);
    if (!review && refunded <= entry.refunded && !entry.review) return;
    const nextRefund = review ? entry.refunded : Math.max(entry.refunded, refunded);
    const net = review ? 0 : commission(entry.amount - nextRefund);
    tx.update(earningRef, {
      refunded: nextRefund, commission: net, review,
      adjustment: body.transaction_status, adjustedAt: Date.now(),
    });
    tx.update(accountRef(db, entry.uid), { earned: admin.firestore.FieldValue.increment(net - entry.commission) });
    return;
  }

  const link = linkRef(db, order.companyId);
  const existing = (await tx.get(link)).data();
  // Read the billing marker again at settlement. Even a concurrent checkout
  // without a code consumes the first payment opportunity if it activates first.
  if (!existing && order.referral && !(await canRefer(db, order.companyId, tx))) return;
  const referral = existing || order.referral;
  if (!referral || referral.uid === order.ownerId || isOwnCompany(referral.uid, company)) return;
  const { uid, code } = referral;
  const createdAt = Date.now();
  const alias = existing?.alias || crypto.randomBytes(5).toString('hex').toUpperCase();
  if (!existing) tx.create(link, { uid, code, alias, createdAt, orderId });
  const earned = commission(order.amount);
  tx.create(earningRef, {
    uid, code, alias, createdAt, companyId: order.companyId,
    companyName: String(company.companyName || company.name || order.companyId).slice(0, 140),
    planId: order.planId, interval: order.interval, amount: order.amount,
    commission: earned, refunded: 0, first: !existing,
  });
  tx.update(accountRef(db, uid), {
    earned: admin.firestore.FieldValue.increment(earned),
    companies: admin.firestore.FieldValue.increment(existing ? 0 : 1),
  });
}

module.exports = { accountRef, ensureAccount, canRefer, checkoutReferral, applyReferralPayment };
