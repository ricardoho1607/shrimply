'use strict';

const crypto = require('node:crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const admin = require('../firebaseAdmin');
const { commission } = require('./referralCommission');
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

async function eligibleReferrer(db, uid, company, tx, recipients) {
  if (uid === company.ownerId) return false;
  const member = await read(db.collection('users').doc(uid), tx);
  if (member?.founderAccessSuspended) return false;
  if (company.teamMembers?.includes(uid) && (member?.companyId !== company.id || member.role !== 'technician')) return false;
  // Recheck at settlement too. A referrer may be disabled after checkout.
  return eligibleIdentities(company.ownerId, uid, true, recipients);
}

async function eligibleIdentities(ownerId, uid, requireVerifiedOwner, recipients) {
  try {
    const [owner, partner] = await Promise.all([ownerId, uid].map(id => admin.auth().getUser(id)));
    if (partner.disabled || !partner.emailVerified || (requireVerifiedOwner && !owner.emailVerified)) return false;
    const email = mailbox(partner.email);
    if (!email || !owner.email || mailbox(owner.email) === email || recipients?.has(email)) return false;
    recipients?.add(email);
    return true;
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

const earningRef = (db, orderId, tier) => db.collection('referralEarnings')
  .doc(tier === 1 ? orderId : orderId + '-tier' + tier);

// A confirmed company referral takes precedence over the signup code.
// Older direct earnings have no tier field. Never follow indirect earnings.
async function upstreamReferrer(db, tx, ownerId) {
  const entries = db.collection('referralEarnings').where('ownerId', '==', ownerId);
  const first = await tx.get(entries.where('first', '==', true));
  const parent = first.docs.map(doc => doc.data())
    .filter(row => (row.tier ?? 1) === 1)
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  if (!parent) {
    // paymentRecipients already checked this user's verified email. The
    // next loop checks the inviter, including mailbox and team restrictions.
    const invite = await read(inviteRef(db, ownerId), tx);
    return invite?.signup === true ? invite : null;
  }
  // A fully reversed first payment cannot qualify a chain on its own.
  if (parent.review || parent.refunded >= parent.amount) {
    const payments = await tx.get(entries.where('companyId', '==', parent.companyId).where('uid', '==', parent.uid));
    if (!payments.docs.some(doc => {
      const row = doc.data();
      return (row.tier ?? 1) === 1 && !row.review && row.refunded < row.amount;
    })) return null;
  }
  return parent;
}

async function paymentRecipients(db, tx, order, company, referral) {
  const recipients = [];
  const emails = new Set();
  const seen = new Set([order.ownerId, company.ownerId]);
  const farm = { ...company, id: order.companyId };
  let candidate = referral;
  for (let tier = 1; tier <= 3 && candidate; tier++) {
    const { uid, code } = candidate;
    if (seen.has(uid) || !await eligibleReferrer(db, uid, farm, tx, emails)) break;
    seen.add(uid);
    recipients.push({ uid, code, tier });
    if (tier < 3) candidate = await upstreamReferrer(db, tx, uid);
  }
  return recipients;
}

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

// An invitation never credits money or commits a company to a referrer.
async function saveInvite(db, uid, value, signup = false) {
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
    tx.create(ref, { code, uid: entry.uid, signup, createdAt: Date.now() });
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
  if (!activating) {
    if (!order.activatedAt || !['refund', 'partial_refund', 'chargeback', 'partial_chargeback', 'cancel', 'deny'].includes(body.transaction_status)) return;
    // Reverse exactly the original recipients, even if their eligibility has
    // changed. Read all three rows before writing any balance adjustments.
    const rows = await tx.getAll(...[1, 2, 3].map(tier => earningRef(db, orderId, tier)));
    for (const row of rows) {
      if (!row.exists) continue;
      const entry = row.data();
      const partial = body.transaction_status.startsWith('partial_');
      const refunded = partial ? Number(body.refund_amount) : entry.amount;
      // Midtrans reports cumulative refunds. Duplicate or older callbacks cannot
      // restore earnings. A missing partial amount needs review before payout.
      const review = partial && (!Number.isSafeInteger(refunded) || refunded <= 0 || refunded > entry.amount);
      if (!review && refunded <= entry.refunded && !entry.review) continue;
      const nextRefund = review ? entry.refunded : Math.max(entry.refunded, refunded);
      const net = review ? 0 : commission(entry.amount - nextRefund, entry.tier);
      tx.update(row.ref, {
        refunded: nextRefund, commission: net, review,
        adjustment: body.transaction_status, adjustedAt: Date.now(),
      });
      tx.update(accountRef(db, entry.uid), { earned: admin.firestore.FieldValue.increment(net - entry.commission) });
    }
    return;
  }

  const link = linkRef(db, order.companyId);
  const existing = (await tx.get(link)).data();
  if (order.activationSkipped === 'referral-conflict') return 'referral-conflict';
  const referral = existing || order.referral;
  if (!referral) return;
  const { uid, code } = referral;
  const recipients = await paymentRecipients(db, tx, order, company, referral);
  const eligible = recipients.length > 0;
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
  for (const recipient of recipients) {
    const earned = commission(order.amount, recipient.tier);
    const sameTeam = company.teamMembers?.includes(recipient.uid) === true;
    tx.create(earningRef(db, orderId, recipient.tier), {
      ...recipient, orderId, alias, createdAt, companyId: order.companyId,
      companyName: String(company.companyName || company.name || order.companyId).slice(0, 140),
      planId: order.planId, interval: order.interval, amount: order.amount,
      discount: order.discount || 0, sameTeam, ownerId: order.ownerId,
      commission: earned, refunded: 0, first: !existing,
    });
    tx.update(accountRef(db, recipient.uid), {
      earned: admin.firestore.FieldValue.increment(earned),
      ...(!existing && recipient.tier === 1 ? { companies: admin.firestore.FieldValue.increment(1) } : {}),
      ...(sameTeam ? { hasTeamEarnings: true } : {}),
    });
  }
}

module.exports = { accountRef, ensureAccount, saveInvite, referralOffer, checkoutReferral, applyReferralPayment };
