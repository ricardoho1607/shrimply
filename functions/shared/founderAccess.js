const { HttpsError } = require("firebase-functions/v2/https");
const { hasPlatformOwnerClaim } = require("../adminIntelligenceCore");

const ADMIN_EMAILS = new Set(["ricardofransiskusho@gmail.com"]);

const assertFounder = (request, action) => {
  const uid = request.auth?.uid;
  const email = String(request.auth?.token?.email || "").toLowerCase();
  if (!uid) {
    throw new HttpsError("unauthenticated", `You must be signed in to ${action}.`);
  }
  if (!ADMIN_EMAILS.has(email) || !hasPlatformOwnerClaim(request.auth)) {
    throw new HttpsError("permission-denied", "This action requires the founder account and platform-owner claim.");
  }
  return uid;
};

module.exports = { assertFounder };
