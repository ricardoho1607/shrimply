'use strict';
const { onCall: firebaseOnCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('../firebaseAdmin');

async function assertCurrentAccess(auth, db, request) {
  if (!request.auth?.uid) return; // Preserve each function's existing anonymous policy.
  const uid = request.auth.uid;
  const [identityResult, userResult] = await Promise.allSettled([
    auth.getUser(uid),
    db.collection('users').doc(uid).get(),
  ]);
  if (identityResult.status === 'rejected') throw new HttpsError('unauthenticated', 'Sign in again to continue.');
  if (userResult.status === 'rejected') throw userResult.reason;
  const identity = identityResult.value;
  const userSnap = userResult.value;
  const profile = userSnap.data() || {};
  const authTime = request.auth.token?.auth_time;
  if (identity.disabled || profile.founderAccessSuspended === true) throw new HttpsError('permission-denied', 'Your Shrimply access has been disabled.');
  if (Number.isFinite(profile.founderSessionValidAfter) && (!Number.isFinite(authTime) || authTime <= profile.founderSessionValidAfter)) {
    throw new HttpsError('unauthenticated', 'Your session was revoked. Sign in again.');
  }
  request._guardedAccess = { uid, identity, userSnap };
}
function onCall(options, handler) {
  const callback = typeof options === 'function' ? options : handler;
  const guarded = async (request, response) => {
    await assertCurrentAccess(admin.auth(), admin.firestore(), request);
    return callback(request, response);
  };
  return typeof options === 'function' ? firebaseOnCall(guarded) : firebaseOnCall(options, guarded);
}
module.exports = { onCall, assertCurrentAccess };
