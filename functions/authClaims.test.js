"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const {
  CLAIMS_VERSION,
  MAX_CLAIMS_BYTES,
  VALID_FARM_PERMISSIONS,
  AUTH_CLAIMS_SERVICE_ACCOUNT,
  extractCompactPermissionOverrides,
  buildUserCustomClaims,
  claimsEqual,
  hasRelevantUserChange,
  getAffectedCompanyMemberUids,
  syncSingleUserClaims,
  handleUserDocumentWritten,
  handleCompanyDocumentWritten,
  syncUserAuthClaims,
  syncCompanyAuthClaims,
} = require("./authClaims");
const { parseArgs, runBackfill } = require("../scripts/backfill-auth-custom-claims.cjs");

test("extractCompactPermissionOverrides keeps only valid boolean farm permissions and omits empty", () => {
  assert.equal(VALID_FARM_PERMISSIONS.length, 22);
  assert.equal(extractCompactPermissionOverrides(null), undefined);
  assert.equal(extractCompactPermissionOverrides(undefined), undefined);
  assert.equal(extractCompactPermissionOverrides({}), undefined);
  assert.equal(extractCompactPermissionOverrides(["viewFarm"]), undefined);
  assert.equal(
    extractCompactPermissionOverrides({ unknownPerm: true, viewFarm: "yes", managePonds: 1 }),
    undefined,
  );
  assert.deepEqual(
    extractCompactPermissionOverrides({
      managePonds: true,
      viewFinance: false,
      unknownPerm: true,
      useOrson: "true",
    }),
    { managePonds: true, viewFinance: false },
  );
});

test("buildUserCustomClaims builds compact verified claims and preserves founder claims", () => {
  const claims = buildUserCustomClaims(
    { platformOwner: true, platformRole: "owner", customFlag: "keep", po: { viewFarm: false } },
    "owner-1",
    { companyId: "farm-1", role: "owner" },
    { ownerId: "owner-1", teamMembers: ["owner-1"] },
  );
  assert.deepEqual(claims, {
    platformOwner: true,
    platformRole: "owner",
    customFlag: "keep",
    cv: CLAIMS_VERSION,
    cid: "farm-1",
    co: true,
    rl: "owner",
    susp: false,
    sva: 0,
  });
  assert.equal("po" in claims, false, "empty overrides must omit po key");
});

test("buildUserCustomClaims enforces reciprocal company membership", () => {
  const memberClaims = buildUserCustomClaims(
    {},
    "mgr-1",
    {
      companyId: "farm-1",
      role: "manager",
      permissionOverrides: { managePonds: true },
    },
    { ownerId: "owner-1", teamMembers: ["owner-1", "mgr-1"] },
  );
  assert.deepEqual(memberClaims, {
    cv: 1,
    cid: "farm-1",
    co: false,
    rl: "manager",
    po: { managePonds: true },
    susp: false,
    sva: 0,
  });

  const staleClaims = buildUserCustomClaims(
    {},
    "stale-1",
    { companyId: "farm-1", role: "manager" },
    { ownerId: "owner-1", teamMembers: ["owner-1"] },
  );
  assert.equal(staleClaims.cid, null);
  assert.equal(staleClaims.co, false);

  const missingCompanyClaims = buildUserCustomClaims(
    {},
    "orphan-1",
    { companyId: "deleted-farm", role: "owner" },
    null,
  );
  assert.equal(missingCompanyClaims.cid, null);
  assert.equal(missingCompanyClaims.co, false);
});

test("buildUserCustomClaims handles user deletion, suspension, session revocation, and size guard", () => {
  const deletedClaims = buildUserCustomClaims(
    { platformOwner: true, cv: 1, cid: "farm-1", co: true, rl: "owner", po: { managePonds: true } },
    "u-1",
    null,
    null,
  );
  assert.deepEqual(deletedClaims, {
    platformOwner: true,
    cv: 1,
    cid: null,
    co: false,
    rl: null,
    susp: false,
    sva: 0,
  });
  assert.equal("po" in deletedClaims, false);

  const suspendedClaims = buildUserCustomClaims(
    {},
    "u-2",
    {
      companyId: "farm-1",
      role: "technician",
      founderAccessSuspended: true,
      founderSessionValidAfter: 1700000123,
    },
    { ownerId: "owner-1", teamMembers: ["owner-1", "u-2"] },
  );
  assert.equal(suspendedClaims.susp, true);
  assert.equal(suspendedClaims.sva, 1700000123);

  const invalidSvaClaims = buildUserCustomClaims(
    {},
    "u-3",
    { founderSessionValidAfter: Number.NaN },
    null,
  );
  assert.equal(invalidSvaClaims.sva, 0);

  const allOverrides = Object.fromEntries(VALID_FARM_PERMISSIONS.map((key) => [key, true]));
  const maxValidClaims = buildUserCustomClaims(
    { platformOwner: true, platformRole: "owner" },
    "u-full",
    {
      companyId: "company_12345678901234567890",
      role: "technician",
      permissionOverrides: allOverrides,
      founderSessionValidAfter: 1760000000,
    },
    { ownerId: "owner-1", teamMembers: ["owner-1", "u-full"] },
  );
  assert.ok(
    Buffer.byteLength(JSON.stringify(maxValidClaims), "utf8") <= MAX_CLAIMS_BYTES,
    "full 22-permission payload must stay within 950-byte guard",
  );

  assert.throws(
    () => buildUserCustomClaims({ hugeBlob: "x".repeat(920) }, "u-big", {}, null),
    /exceeds 950 bytes/,
  );
});

test("claimsEqual performs order-independent deep comparison", () => {
  assert.equal(
    claimsEqual(
      { cv: 1, cid: "farm", po: { managePonds: true, viewFarm: false } },
      { po: { viewFarm: false, managePonds: true }, cid: "farm", cv: 1 },
    ),
    true,
  );
  assert.equal(
    claimsEqual(
      { cv: 1, cid: "farm", po: { managePonds: true } },
      { cv: 1, cid: "farm" },
    ),
    false,
  );
  assert.equal(claimsEqual(null, { cv: 1 }), false);
  assert.equal(claimsEqual({ cv: 1, rl: null }, { cv: 1, rl: "manager" }), false);
});

test("hasRelevantUserChange and getAffectedCompanyMemberUids fast-exit on unrelated updates", () => {
  const baseUser = {
    companyId: "farm-1",
    role: "manager",
    permissionOverrides: { managePonds: true },
    founderAccessSuspended: false,
    founderSessionValidAfter: 0,
    name: "Old Name",
    lastActive: "2026-01-01",
  };
  assert.equal(
    hasRelevantUserChange(baseUser, { ...baseUser, name: "New Name", lastActive: "2026-01-02" }),
    false,
  );
  assert.equal(hasRelevantUserChange(baseUser, { ...baseUser, role: "technician" }), true);
  assert.equal(hasRelevantUserChange(baseUser, { ...baseUser, companyId: "farm-2" }), true);
  assert.equal(
    hasRelevantUserChange(baseUser, { ...baseUser, permissionOverrides: {} }),
    true,
  );
  assert.equal(
    hasRelevantUserChange(baseUser, { ...baseUser, founderAccessSuspended: true }),
    true,
  );
  assert.equal(
    hasRelevantUserChange(baseUser, { ...baseUser, founderSessionValidAfter: 500 }),
    true,
  );

  const baseCompany = {
    ownerId: "owner-1",
    teamMembers: ["owner-1", "tech-1"],
    companyName: "Farm A",
    webPondRevision: 1,
  };
  assert.deepEqual(
    getAffectedCompanyMemberUids(baseCompany, {
      ...baseCompany,
      companyName: "Farm A Renamed",
      webPondRevision: 2,
      teamMembers: ["tech-1", "owner-1"],
    }),
    [],
  );
  assert.deepEqual(
    getAffectedCompanyMemberUids(baseCompany, {
      ...baseCompany,
      teamMembers: ["owner-1", "tech-2"],
    }).sort(),
    ["tech-1", "tech-2"],
  );
  assert.deepEqual(
    getAffectedCompanyMemberUids(baseCompany, {
      ...baseCompany,
      ownerId: "owner-2",
    }).sort(),
    ["owner-1", "owner-2"],
  );
  assert.deepEqual(
    getAffectedCompanyMemberUids(baseCompany, null).sort(),
    ["owner-1", "tech-1"],
  );
});

test("syncSingleUserClaims skips unchanged writes and handles auth/user-not-found", async () => {
  const setCalls = [];
  const authRecords = new Map([
    ["u-1", { uid: "u-1", customClaims: { platformOwner: true } }],
  ]);
  const auth = {
    getUser: async (uid) => {
      if (!authRecords.has(uid)) {
        throw Object.assign(new Error("User not found"), { code: "auth/user-not-found" });
      }
      return authRecords.get(uid);
    },
    setCustomUserClaims: async (uid, claims) => {
      setCalls.push({ uid, claims });
      authRecords.set(uid, { uid, customClaims: claims });
    },
  };
  const docs = new Map([
    ["users/u-1", { companyId: "farm-1", role: "owner" }],
    ["companies/farm-1", { ownerId: "u-1", teamMembers: ["u-1"] }],
  ]);
  const db = {
    collection: (col) => ({
      doc: (id) => ({
        get: async () => {
          const key = `${col}/${id}`;
          return docs.has(key)
            ? { exists: true, data: () => docs.get(key) }
            : { exists: false, data: () => undefined };
        },
      }),
    }),
  };

  const missing = await syncSingleUserClaims("ghost", { db, auth });
  assert.equal(missing.skipped, "auth-not-found");
  assert.equal(setCalls.length, 0);

  const first = await syncSingleUserClaims("u-1", { db, auth });
  assert.equal(first.updated, true);
  assert.equal(setCalls.length, 1);
  assert.equal(setCalls[0].claims.platformOwner, true);
  assert.equal(setCalls[0].claims.cid, "farm-1");
  assert.equal(setCalls[0].claims.co, true);

  const second = await syncSingleUserClaims("u-1", { db, auth });
  assert.equal(second.updated, false);
  assert.equal(second.skipped, "unchanged");
  assert.equal(setCalls.length, 1);
});

test("trigger handlers fast-exit on unrelated writes and sync affected members on membership change", async () => {
  let authCalls = 0;
  const authState = new Map([
    ["u-removed", { uid: "u-removed", customClaims: { cv: 1, cid: "farm-1", co: false, rl: "manager", susp: false, sva: 0 } }],
    ["u-moved", { uid: "u-moved", customClaims: { cv: 1, cid: "farm-1", co: false, rl: "technician", susp: false, sva: 0 } }],
    ["u-added", { uid: "u-added", customClaims: {} }],
  ]);
  const auth = {
    getUser: async (uid) => {
      authCalls += 1;
      return authState.get(uid);
    },
    setCustomUserClaims: async (uid, claims) => {
      authState.set(uid, { uid, customClaims: claims });
    },
  };
  const docs = new Map([
    ["users/u-removed", { companyId: "farm-1", role: "manager" }],
    ["users/u-moved", { companyId: "farm-2", role: "technician" }],
    ["users/u-added", { companyId: "farm-1", role: "technician" }],
    ["companies/farm-2", { ownerId: "other-owner", teamMembers: ["other-owner", "u-moved"] }],
  ]);
  const db = {
    collection: (col) => ({
      doc: (id) => ({
        get: async () => {
          const key = `${col}/${id}`;
          return docs.has(key)
            ? { exists: true, data: () => docs.get(key) }
            : { exists: false, data: () => undefined };
        },
      }),
    }),
  };

  const snap = (data) => (data ? { exists: true, data: () => data } : { exists: false, data: () => undefined });

  const noopUser = await handleUserDocumentWritten(
    {
      params: { uid: "u-added" },
      data: {
        before: snap({ companyId: "farm-1", role: "technician", lastActive: "t1" }),
        after: snap({ companyId: "farm-1", role: "technician", lastActive: "t2" }),
      },
    },
    { db, auth },
  );
  assert.equal(noopUser.skipped, "no-relevant-change");
  assert.equal(authCalls, 0);

  const noopCompany = await handleCompanyDocumentWritten(
    {
      params: { companyId: "farm-1" },
      data: {
        before: snap({ ownerId: "owner-1", teamMembers: ["owner-1"], webPondRevision: 1 }),
        after: snap({ ownerId: "owner-1", teamMembers: ["owner-1"], webPondRevision: 2 }),
      },
    },
    { db, auth },
  );
  assert.equal(noopCompany.skipped, "no-membership-change");
  assert.equal(authCalls, 0);

  const companyResult = await handleCompanyDocumentWritten(
    {
      params: { companyId: "farm-1" },
      data: {
        before: snap({ ownerId: "owner-1", teamMembers: ["owner-1", "u-removed", "u-moved"] }),
        after: snap({ ownerId: "owner-1", teamMembers: ["owner-1", "u-added"] }),
      },
    },
    { db, auth },
  );
  assert.deepEqual(companyResult.affectedUids.sort(), ["u-added", "u-moved", "u-removed"]);
  assert.equal(authState.get("u-removed").customClaims.cid, null);
  assert.equal(authState.get("u-moved").customClaims.cid, "farm-2");
  assert.equal(authState.get("u-added").customClaims.cid, "farm-1");
});

test("Firestore triggers target asia-southeast1 with retry and Auth write service account", () => {
  for (const fn of [syncUserAuthClaims, syncCompanyAuthClaims]) {
    assert.deepEqual(fn.__endpoint.region, ["asia-southeast1"]);
    assert.equal(fn.__endpoint.eventTrigger.retry, true);
    assert.equal(fn.__endpoint.serviceAccountEmail, AUTH_CLAIMS_SERVICE_ACCOUNT);
  }
});

test("backfill script defaults to dry-run, rejects conflicting flags, and updates only with apply", async () => {
  assert.deepEqual(parseArgs([]), {
    apply: false,
    dryRun: true,
    projectId: "investashrimp-5d9e5",
    maxUsers: Infinity,
  });
  assert.equal(parseArgs(["--apply"]).apply, true);
  assert.throws(() => parseArgs(["--dry-run", "--apply"]));

  const setCalls = [];
  const authRecords = new Map([
    ["u-owner", { uid: "u-owner", customClaims: { platformOwner: true } }],
    ["u-synced", { uid: "u-synced", customClaims: { cv: 1, cid: "farm-1", co: false, rl: "manager", susp: false, sva: 0 } }],
  ]);
  const auth = {
    getUser: async (uid) => {
      if (!authRecords.has(uid)) {
        throw Object.assign(new Error("Missing"), { code: "auth/user-not-found" });
      }
      return authRecords.get(uid);
    },
    setCustomUserClaims: async (uid, claims) => {
      setCalls.push({ uid, claims });
      authRecords.set(uid, { uid, customClaims: claims });
    },
  };
  const userDocs = [
    { id: "u-ghost", data: () => ({ companyId: "farm-1", role: "technician" }) },
    { id: "u-owner", data: () => ({ companyId: "farm-1", role: "owner" }) },
    { id: "u-synced", data: () => ({ companyId: "farm-1", role: "manager" }) },
  ];
  const companies = new Map([
    ["farm-1", { ownerId: "u-owner", teamMembers: ["u-owner", "u-synced"] }],
  ]);
  const db = {
    collection: (name) => ({
      doc: (id) => ({ id, collection: name }),
      orderBy: () => ({
        limit: () => ({
          get: async () => ({ empty: false, docs: userDocs }),
          startAfter: () => ({ get: async () => ({ empty: true, docs: [] }) }),
        }),
      }),
    }),
    getAll: async (...refs) => refs.map((ref) => (
      companies.has(ref.id)
        ? { exists: true, data: () => companies.get(ref.id) }
        : { exists: false, data: () => undefined }
    )),
  };

  const drySummary = await runBackfill({ db, auth, apply: false });
  assert.equal(drySummary.mode, "dry-run");
  assert.equal(drySummary.scanned, 3);
  assert.equal(drySummary.wouldUpdate, 1);
  assert.equal(drySummary.updated, 0);
  assert.equal(drySummary.unchanged, 1);
  assert.equal(drySummary.skippedAuthNotFound, 1);
  assert.equal(setCalls.length, 0);

  const applySummary = await runBackfill({ db, auth, apply: true });
  assert.equal(applySummary.mode, "apply");
  assert.equal(applySummary.updated, 1);
  assert.equal(setCalls.length, 1);
  assert.equal(setCalls[0].uid, "u-owner");
  assert.equal(setCalls[0].claims.platformOwner, true);
  assert.equal(setCalls[0].claims.cid, "farm-1");
  assert.equal(setCalls[0].claims.co, true);
});

test("handleUserDocumentWritten swallows non-retryable Auth and payload-size errors", async () => {
  const snap = (data) => (data ? { exists: true, data: () => data } : { exists: false, data: () => undefined });
  const db = {
    collection: () => ({
      doc: () => ({
        get: async () => ({ exists: true, data: () => ({ ownerId: "u-perm", teamMembers: ["u-perm"] }) }),
      }),
    }),
  };

  const permDeniedAuth = {
    getUser: async (uid) => ({ uid, customClaims: {} }),
    setCustomUserClaims: async () => {
      throw Object.assign(new Error("Insufficient permission"), { code: "auth/insufficient-permission" });
    },
  };
  const permResult = await handleUserDocumentWritten(
    {
      params: { uid: "u-perm" },
      data: { before: snap(null), after: snap({ companyId: "farm-1", role: "owner" }) },
    },
    { db, auth: permDeniedAuth },
  );
  assert.equal(permResult.updated, false);
  assert.equal(permResult.skipped, "non-retryable-error");
  assert.equal(permResult.errorCode, "auth/insufficient-permission");

  const hugeClaimsAuth = {
    getUser: async (uid) => ({ uid, customClaims: { legacyBlob: "x".repeat(920) } }),
    setCustomUserClaims: async () => {
      throw new Error("should not be called when payload overflows");
    },
  };
  const sizeResult = await handleUserDocumentWritten(
    {
      params: { uid: "u-perm" },
      data: { before: snap(null), after: snap({ companyId: "farm-1", role: "owner" }) },
    },
    { db, auth: hugeClaimsAuth },
  );
  assert.equal(sizeResult.updated, false);
  assert.equal(sizeResult.skipped, "non-retryable-error");
  assert.equal(sizeResult.errorCode, "auth-claims/payload-too-large");
});

test("handleCompanyDocumentWritten isolates per-member failures and syncs healthy members", async () => {
  const snap = (data) => (data ? { exists: true, data: () => data } : { exists: false, data: () => undefined });
  const updatedUids = [];
  const db = {
    collection: (col) => ({
      doc: (id) => ({
        get: async () => {
          if (col === "users") return { exists: true, data: () => ({ companyId: "farm-1", role: "technician" }) };
          return { exists: true, data: () => ({ ownerId: "owner-1", teamMembers: ["owner-1", "u-bad", "u-good"] }) };
        },
      }),
    }),
  };
  const auth = {
    getUser: async (uid) => ({ uid, customClaims: uid === "u-bad" ? { huge: "y".repeat(930) } : {} }),
    setCustomUserClaims: async (uid) => {
      updatedUids.push(uid);
    },
  };

  const result = await handleCompanyDocumentWritten(
    {
      params: { companyId: "farm-1" },
      data: {
        before: snap({ ownerId: "owner-1", teamMembers: ["owner-1"] }),
        after: snap({ ownerId: "owner-1", teamMembers: ["owner-1", "u-bad", "u-good"] }),
      },
    },
    { db, auth },
  );
  assert.deepEqual(updatedUids, ["u-good"]);
  assert.equal(result.results.find((item) => item.uid === "u-bad")?.skipped, "non-retryable-error");
  assert.equal(result.results.find((item) => item.uid === "u-good")?.updated, true);
});
