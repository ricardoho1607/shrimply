"use strict";

const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const admin = require("./firebaseAdmin");

const CLAIMS_VERSION = 1;
const MAX_CLAIMS_BYTES = 950;
const COMPANY_SYNC_CONCURRENCY = 8;

// Existing Firebase Admin runtime identity with Firebase Auth write permissions,
// plus roles/eventarc.eventReceiver and roles/run.invoker for Gen 2 Firestore triggers
// (the default Compute identity stays read-only for Firebase Authentication).
const AUTH_CLAIMS_SERVICE_ACCOUNT =
  "firebase-adminsdk-fbsvc@investashrimp-5d9e5.iam.gserviceaccount.com";

const NON_RETRYABLE_ERROR_CODES = new Set([
  "auth/insufficient-permission",
  "auth/invalid-uid",
  "auth/user-not-found",
  "auth-claims/payload-too-large",
]);

const isNonRetryableAuthClaimsError = (error) => {
  const code = typeof error?.code === "string" ? error.code : "";
  return NON_RETRYABLE_ERROR_CODES.has(code);
};

const VALID_FARM_PERMISSIONS = Object.freeze([
  "viewFarm",
  "managePonds",
  "recordPondData",
  "manageCycles",
  "manageEnterpriseBlocks",
  "manageLabReports",
  "manageFeedInventory",
  "manageHarvests",
  "viewAssets",
  "manageAssets",
  "logAssetMaintenance",
  "viewFinance",
  "manageFinance",
  "viewReports",
  "exportReports",
  "useOrson",
  "editCompanySettings",
  "manageTeam",
  "submitDiseaseReports",
  "resolveDiseaseReports",
  "manageMarketplace",
  "manageCompanyDeletion",
]);

const MANAGED_CLAIM_KEYS = Object.freeze([
  "cv",
  "cid",
  "co",
  "rl",
  "po",
  "susp",
  "sva",
]);

const isPlainObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const normalizeOptionalString = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const normalizeSessionValidAfter = (value) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const extractCompactPermissionOverrides = (raw) => {
  if (!isPlainObject(raw)) return undefined;
  const compact = {};
  let count = 0;
  for (const key of VALID_FARM_PERMISSIONS) {
    if (typeof raw[key] === "boolean") {
      compact[key] = raw[key];
      count += 1;
    }
  }
  return count > 0 ? compact : undefined;
};

const buildUserCustomClaims = (existingClaims, uid, userData, companyData) => {
  const nextClaims = {};
  if (isPlainObject(existingClaims)) {
    for (const [key, value] of Object.entries(existingClaims)) {
      if (!MANAGED_CLAIM_KEYS.includes(key) && value !== undefined) {
        nextClaims[key] = value;
      }
    }
  }

  const companyId = normalizeOptionalString(userData?.companyId);
  const isOwner = Boolean(companyId && companyData && companyData.ownerId === uid);
  const isVerifiedMember = Boolean(
    companyId
    && companyData
    && (
      isOwner
      || (Array.isArray(companyData.teamMembers) && companyData.teamMembers.includes(uid))
    ),
  );

  nextClaims.cv = CLAIMS_VERSION;
  nextClaims.cid = isVerifiedMember ? companyId : null;
  nextClaims.co = isOwner;
  nextClaims.rl = normalizeOptionalString(userData?.role);

  const compactOverrides = extractCompactPermissionOverrides(userData?.permissionOverrides);
  if (compactOverrides) {
    nextClaims.po = compactOverrides;
  }

  nextClaims.susp = userData?.founderAccessSuspended === true;
  nextClaims.sva = normalizeSessionValidAfter(userData?.founderSessionValidAfter);

  const byteLength = Buffer.byteLength(JSON.stringify(nextClaims), "utf8");
  if (byteLength > MAX_CLAIMS_BYTES) {
    const err = new Error(
      `Custom claims payload for user ${uid} exceeds ${MAX_CLAIMS_BYTES} bytes (${byteLength} bytes).`,
    );
    err.code = "auth-claims/payload-too-large";
    throw err;
  }

  return nextClaims;
};

const claimsEqual = (a, b) => {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!claimsEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA = Object.keys(a).filter((key) => a[key] !== undefined);
  const keysB = Object.keys(b).filter((key) => b[key] !== undefined);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !claimsEqual(a[key], b[key])) {
      return false;
    }
  }
  return true;
};

const hasRelevantUserChange = (before, after) => {
  if (!before || !after) return true;
  if (normalizeOptionalString(before.companyId) !== normalizeOptionalString(after.companyId)) {
    return true;
  }
  if (normalizeOptionalString(before.role) !== normalizeOptionalString(after.role)) {
    return true;
  }
  if ((before.founderAccessSuspended === true) !== (after.founderAccessSuspended === true)) {
    return true;
  }
  if (
    normalizeSessionValidAfter(before.founderSessionValidAfter)
    !== normalizeSessionValidAfter(after.founderSessionValidAfter)
  ) {
    return true;
  }
  const beforeOverrides = extractCompactPermissionOverrides(before.permissionOverrides) || null;
  const afterOverrides = extractCompactPermissionOverrides(after.permissionOverrides) || null;
  return !claimsEqual(beforeOverrides, afterOverrides);
};

const extractMemberSet = (companyData) => {
  const members = new Set();
  if (!companyData || !Array.isArray(companyData.teamMembers)) return members;
  for (const memberId of companyData.teamMembers) {
    const normalized = normalizeOptionalString(memberId);
    if (normalized) members.add(normalized);
  }
  return members;
};

const getAffectedCompanyMemberUids = (before, after) => {
  const affected = new Set();
  if (!before && !after) return [];

  const beforeOwner = normalizeOptionalString(before?.ownerId);
  const afterOwner = normalizeOptionalString(after?.ownerId);
  const beforeMembers = extractMemberSet(before);
  const afterMembers = extractMemberSet(after);

  if (!before && after) {
    if (afterOwner) affected.add(afterOwner);
    for (const uid of afterMembers) affected.add(uid);
    return Array.from(affected);
  }

  if (before && !after) {
    if (beforeOwner) affected.add(beforeOwner);
    for (const uid of beforeMembers) affected.add(uid);
    return Array.from(affected);
  }

  if (beforeOwner !== afterOwner) {
    if (beforeOwner) affected.add(beforeOwner);
    if (afterOwner) affected.add(afterOwner);
  }

  for (const uid of beforeMembers) {
    if (!afterMembers.has(uid)) affected.add(uid);
  }
  for (const uid of afterMembers) {
    if (!beforeMembers.has(uid)) affected.add(uid);
  }

  return Array.from(affected);
};

const runWithConcurrency = async (items, limit, worker) => {
  const queue = Array.from(items);
  const workerCount = Math.min(Math.max(1, limit), queue.length);
  const results = [];
  let cursor = 0;

  const runNext = async () => {
    while (cursor < queue.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(queue[index], index);
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runNext()));
  return results;
};

const syncSingleUserClaims = async (uid, options = {}) => {
  const db = options.db || admin.firestore();
  const auth = options.auth || admin.auth();
  const dryRun = options.dryRun === true;

  let authUser;
  try {
    authUser = await auth.getUser(uid);
  } catch (error) {
    if (error && error.code === "auth/user-not-found") {
      return { uid, updated: false, skipped: "auth-not-found" };
    }
    throw error;
  }

  let resolvedUserData;
  if (Object.prototype.hasOwnProperty.call(options, "userData") && options.userData !== undefined) {
    resolvedUserData = options.userData;
  } else {
    const userSnap = await db.collection("users").doc(uid).get();
    resolvedUserData = userSnap.exists ? userSnap.data() : null;
  }

  const companyId = normalizeOptionalString(resolvedUserData?.companyId);
  let resolvedCompanyData = null;
  if (companyId) {
    if (
      Object.prototype.hasOwnProperty.call(options, "companyData")
      && options.companyData !== undefined
    ) {
      resolvedCompanyData = options.companyData;
    } else if (options.companyCache && options.companyCache.has(companyId)) {
      resolvedCompanyData = options.companyCache.get(companyId);
    } else {
      const companySnap = await db.collection("companies").doc(companyId).get();
      resolvedCompanyData = companySnap.exists ? companySnap.data() : null;
      if (options.companyCache) {
        options.companyCache.set(companyId, resolvedCompanyData);
      }
    }
  }

  const existingClaims = authUser.customClaims || {};
  let nextClaims;
  try {
    nextClaims = buildUserCustomClaims(
      existingClaims,
      uid,
      resolvedUserData,
      resolvedCompanyData,
    );
  } catch (error) {
    if (options.swallowNonRetryable === true && isNonRetryableAuthClaimsError(error)) {
      console.error("[authClaims] Non-retryable claims build error:", { uid, code: error.code, message: error.message });
      return { uid, updated: false, skipped: "non-retryable-error", errorCode: error.code };
    }
    throw error;
  }

  if (claimsEqual(existingClaims, nextClaims)) {
    return { uid, updated: false, skipped: "unchanged", claims: nextClaims };
  }

  if (!dryRun) {
    try {
      await auth.setCustomUserClaims(uid, nextClaims);
    } catch (error) {
      if (options.swallowNonRetryable === true && isNonRetryableAuthClaimsError(error)) {
        console.error("[authClaims] Non-retryable Auth write error:", { uid, code: error.code, message: error.message });
        return { uid, updated: false, skipped: "non-retryable-error", errorCode: error.code };
      }
      throw error;
    }
  }
  return { uid, updated: true, dryRun, claims: nextClaims };
};

const handleUserDocumentWritten = async (event, deps = {}) => {
  const uid = normalizeOptionalString(event?.params?.uid);
  if (!uid) return { skipped: "missing-uid" };

  const before = event?.data?.before?.exists ? event.data.before.data() : null;
  const after = event?.data?.after?.exists ? event.data.after.data() : null;

  if (!before && !after) return { uid, skipped: "empty-event" };
  if (before && after && !hasRelevantUserChange(before, after)) {
    return { uid, skipped: "no-relevant-change" };
  }

  if (!after) {
    return syncSingleUserClaims(uid, {
      db: deps.db,
      auth: deps.auth,
      userData: null,
      companyData: null,
      swallowNonRetryable: true,
    });
  }

  return syncSingleUserClaims(uid, {
    db: deps.db,
    auth: deps.auth,
    userData: after,
    swallowNonRetryable: true,
  });
};

const handleCompanyDocumentWritten = async (event, deps = {}) => {
  const companyId = normalizeOptionalString(event?.params?.companyId);
  if (!companyId) return { skipped: "missing-company-id" };

  const before = event?.data?.before?.exists ? event.data.before.data() : null;
  const after = event?.data?.after?.exists ? event.data.after.data() : null;

  const affectedUids = getAffectedCompanyMemberUids(before, after);
  if (affectedUids.length === 0) {
    return { companyId, skipped: "no-membership-change", synced: 0 };
  }

  const companyCache = new Map([[companyId, after]]);
  const transientErrors = [];
  const results = await runWithConcurrency(
    affectedUids,
    COMPANY_SYNC_CONCURRENCY,
    async (uid) => {
      try {
        return await syncSingleUserClaims(uid, {
          db: deps.db,
          auth: deps.auth,
          companyCache,
          swallowNonRetryable: true,
        });
      } catch (error) {
        if (isNonRetryableAuthClaimsError(error)) {
          console.error("[authClaims] Non-retryable member sync error:", { companyId, uid, code: error.code, message: error.message });
          return { uid, updated: false, skipped: "non-retryable-error", errorCode: error.code };
        }
        transientErrors.push({ uid, error });
        return { uid, updated: false, skipped: "transient-error", errorCode: error?.code || "unknown" };
      }
    },
  );

  if (transientErrors.length > 0) {
    throw transientErrors[0].error;
  }

  return { companyId, affectedUids, results };
};

const syncUserAuthClaims = onDocumentWritten(
  {
    document: "users/{uid}",
    region: "asia-southeast1",
    retry: true,
    serviceAccount: AUTH_CLAIMS_SERVICE_ACCOUNT,
  },
  (event) => handleUserDocumentWritten(event),
);

const syncCompanyAuthClaims = onDocumentWritten(
  {
    document: "companies/{companyId}",
    region: "asia-southeast1",
    retry: true,
    serviceAccount: AUTH_CLAIMS_SERVICE_ACCOUNT,
  },
  (event) => handleCompanyDocumentWritten(event),
);

module.exports = {
  CLAIMS_VERSION,
  MAX_CLAIMS_BYTES,
  VALID_FARM_PERMISSIONS,
  AUTH_CLAIMS_SERVICE_ACCOUNT,
  isNonRetryableAuthClaimsError,
  extractCompactPermissionOverrides,
  buildUserCustomClaims,
  claimsEqual,
  hasRelevantUserChange,
  getAffectedCompanyMemberUids,
  runWithConcurrency,
  syncSingleUserClaims,
  handleUserDocumentWritten,
  handleCompanyDocumentWritten,
  syncUserAuthClaims,
  syncCompanyAuthClaims,
};
