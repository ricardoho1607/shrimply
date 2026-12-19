'use strict';

const crypto = require('node:crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const admin = require('../firebaseAdmin');
const { BILLING_INTERVALS } = require('./companyPlans');
const { enforceFixedWindowLimits } = require('../abuseProtection');

const accountRef = (db, uid) => db.collection('referralAccounts').doc(uid);
const codeRef = (db, code) => db.collection('referralCodes').doc(code);
const linkRef = (db, companyId) => db.collection('referralLinks').doc(companyId);
const inviteRef = (db, uid) => db.collection('referralInvites').doc(uid);
const read = async (ref, tx) => (await (tx ? tx.get(ref) : ref.get())).data();
// Use Auth records, never editable profile emails. Gmail aliases share a
// mailbox. Dots and plus signs can identify distinct users on other domains.
function mailbox(email) {
  const address = (email || '').trim().toLowerCase();
  const match = /^([^@]+)@(gmail|googlemail)\.com$/.exec(address);
  return match ? match[1].split('+')[0].replace(/\./g, '') + '@gmail.com' : address;
}

async function eligibleReferrer(db, uid, company, tx) {
  if (uid === company.ownerId) return false;
  const member = await read(db.collection('users').doc(uid), tx);
  if (member?.founderAccessSuspended) return false;
  if (company.teamMembers?.includes(uid) && (member?.companyId !== company.id || member.role !== 'technician')) return false;
  // Recheck at settlement too. A referrer may be disabled after checkout.
  return eligibleIdentities(company.ownerId, uid, true);
}

async function eligibleIdentities(ownerId, uid, requireVerifiedOwner) {
  try {
    const [owner, partner] = await Promise.all([ownerId, uid].map(id => admin.auth().getUser(id)));
    if (partner.disabled || !partner.emailVerified || (requireVerifiedOwner && !owner.emailVerified)) return false;
    return !!partner.email && !!owner.email && mailbox(owner.email) !== mailbox(partner.email);
  } catch (error) {
    if (error.code === 'auth/user-not-found') return false;
    throw error;
  }
}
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

function normalizeCode(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!/^[A-F0-9]{10}$/.test(code)) throw new HttpsError('invalid-argument', 'Check the referral code.', { field: 'referralCode' });
  return code;
}

// A link is a suggestion for this account. Only a paid order links a company.
async function saveInvite(db, uid, value) {
  const code = normalizeCode(value);
  const ref = inviteRef(db, uid);
  return db.runTransaction(async tx => {
    const saved = await read(ref, tx);
    if (saved) return { code: saved.code };
    const entry = await read(codeRef(db, code), tx);
    if (!entry || entry.uid === uid) throw new HttpsError('invalid-argument', 'Invalid referral invitation.');
    // Signup may still be waiting for email verification. Verify both
    // identities again before taking payment.
    const partner = await read(db.collection('users').doc(entry.uid), tx);
    if (partner?.founderAccessSuspended || !await eligibleIdentities(uid, entry.uid, false)) {
      throw new HttpsError('invalid-argument', 'Invalid referral invitation.');
    }
    tx.create(ref, { code, uid: entry.uid, createdAt: Date.now() });
    return { code };
  });
}

async function referralOffer(db, company, includeInvite = true) {
  const linked = await read(linkRef(db, company.id));
  if (linked) return { canUseReferral: false, discountMonths: linked.remainingMonths || 0 };
  if (!(await canRefer(db, company.id))) return { canUseReferral: false, discountMonths: 0 };
  const invite = includeInvite && await read(inviteRef(db, company.ownerId));
  const savedCode = invite && await eligibleReferrer(db, invite.uid, company) ? invite.code : '';
  return { canUseReferral: true, savedCode, discountMonths: 0 };
}

async function checkoutReferral(db, company, value, interval, price) {
  const offer = await referralOffer(db, company, value == null);
  const input = value ?? offer.savedCode;
  let referral = null;
  if (input) {
    const code = normalizeCode(input);
    await enforceFixedWindowLimits({ db, admin, limits: [
      { namespace: 'referralLookup', scope: company.ownerId, limit: 15, windowMs: 60000 },
    ] });
    const entry = await read(codeRef(db, code));
    if (!offer.canUseReferral || !entry || (code !== offer.savedCode && !(await eligibleReferrer(db, entry.uid, company)))) {
      throw new HttpsError('failed-precondition', 'This referral code cannot be used for this company.', { field: 'referralCode' });
    }
    referral = { code, uid: entry.uid };
  }
  const months = BILLING_INTERVALS[interval].months;
  const discountMonths = Math.min(months, referral ? 4 : offer.discountMonths);
  const discount = Math.round(price * discountMonths / (5 * months));
  return { referral, amount: price - discount, discount, discountMonths };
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
  if (order.activationSkipped === 'referral-conflict') return 'referral-conflict';
  const referral = existing || order.referral;
  if (!referral) return;
  const { uid, code } = referral;
  const eligible = uid !== order.ownerId && await eligibleReferrer(db, uid, { ...company, id: order.companyId }, tx);
  const first = !existing && await canRefer(db, order.companyId, tx);
  const remaining = existing ? existing.remainingMonths || 0 : 4;
  const used = order.discountMonths || 0;
  // Multiple Snap checkouts can settle out of order. Never grant the same
  // discounted months twice or silently switch the customer's referrer.
  if (used && (used > remaining || (!existing && !first) ||
    (order.referral && (uid !== order.referral.uid || !eligible)))) {
    return 'referral-conflict';
  }
  if (!existing && (!first || !eligible)) return;
  const createdAt = Date.now();
  const alias = existing?.alias || crypto.randomBytes(5).toString('hex').toUpperCase();
  if (!existing) {
    tx.create(link, { uid, code, alias, createdAt, orderId, remainingMonths: used ? remaining - used : 0 });
  } else if (used) {
    tx.update(link, { remainingMonths: remaining - used });
  }
  if (!eligible) return;
  const earned = commission(order.amount);
  const sameTeam = company.teamMembers?.includes(uid) === true;
  tx.create(earningRef, {
    uid, code, alias, createdAt, companyId: order.companyId,
    companyName: String(company.companyName || company.name || order.companyId).slice(0, 140),
    planId: order.planId, interval: order.interval, amount: order.amount,
    discount: order.discount || 0, sameTeam, ownerId: order.ownerId,
    commission: earned, refunded: 0, first: !existing,
  });
  tx.update(accountRef(db, uid), {
    earned: admin.firestore.FieldValue.increment(earned),
    companies: admin.firestore.FieldValue.increment(existing ? 0 : 1),
    ...(sameTeam ? { hasTeamEarnings: true } : {}),
  });
}

module.exports = { accountRef, ensureAccount, saveInvite, referralOffer, checkoutReferral, applyReferralPayment };
