"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { after, before, beforeEach, test } = require("node:test");
const {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, writeBatch } = require("firebase/firestore");

const projectId = "demo-shrimply-auth-claims";
let env;

const seed = async (entries) => {
  await env.withSecurityRulesDisabled(async (context) => {
    for (const [docPath, data] of entries) {
      await setDoc(doc(context.firestore(), docPath), data);
    }
  });
};

const startRegisteredCycle = (db, companyId, pondId, pondName) => {
  const batch = writeBatch(db);
  batch.set(doc(db, `companies/${companyId}/ponds/${pondId}`), {
    pondName,
    physicalPondId: "registered",
    cycleStatus: "active",
  });
  batch.update(doc(db, `companies/${companyId}/physicalPonds/registered`), {
    status: "active",
    activePondId: pondId,
  });
  return batch.commit();
};

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  test(
    "Auth claims Firestore rules tests require the local Firestore emulator",
    { skip: "Run through firebase emulators:exec --only firestore." },
    () => {},
  );
} else {
  before(async () => {
    env = await initializeTestEnvironment({
      projectId,
      firestore: {
        rules: fs.readFileSync(path.resolve(__dirname, "..", "firestore.rules"), "utf8"),
      },
    });
  });

  beforeEach(async () => {
    await env.clearFirestore();
  });

  after(async () => {
    await env?.cleanup();
  });

  test("owner with fresh cv:1 claims reads and writes ponds, billing, and summaries via fast path", async () => {
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner"], businessSize: "medium" }],
      ["companies/farm/physicalPonds/registered", { pondName: "Pond 1", status: "idle" }],
      ["companies/farm/billing/current", { planId: "free", status: "free" }],
      ["companies/farm/summaries/dashboard", { operationalSummaryVersion: 1 }],
    ]);

    const ownerDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: false,
      sva: 0,
      auth_time: 1000,
    }).firestore();

    await assertSucceeds(getDoc(doc(ownerDb, "companies/farm")));
    await assertSucceeds(getDoc(doc(ownerDb, "companies/farm/billing/current")));
    await assertSucceeds(getDoc(doc(ownerDb, "companies/farm/summaries/dashboard")));
    await assertSucceeds(startRegisteredCycle(ownerDb, "farm", "pond-1", "Pond 1"));
    await assertSucceeds(getDoc(doc(ownerDb, "companies/farm/ponds/pond-1")));
    await assertSucceeds(updateDoc(doc(ownerDb, "companies/farm/ponds/pond-1"), {
      samplings: [{ id: "s1", date: "2026-10-01" }],
    }));
  });

  test("manager with cv:1 claims enforces role defaults and po overrides", async () => {
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner", "mgr"], businessSize: "medium" }],
      ["users/mgr", { email: "mgr@example.invalid", companyId: "farm", role: "manager" }],
      ["companies/farm/physicalPonds/registered", { pondName: "Pond 1", status: "idle" }],
      ["companies/farm/expenses/exp-1", { companyId: "farm", reference: "MANUAL-1", amount: 500 }],
    ]);

    const managerDb = env.authenticatedContext("mgr", {
      cv: 1,
      cid: "farm",
      co: false,
      rl: "manager",
      susp: false,
      sva: 0,
      auth_time: 1000,
    }).firestore();

    await assertSucceeds(getDoc(doc(managerDb, "companies/farm/expenses/exp-1")));
    await assertSucceeds(setDoc(doc(managerDb, "companies/farm/expenses/exp-2"), {
      companyId: "farm",
      reference: "MANUAL-2",
      amount: 750,
    }));
    await assertFails(startRegisteredCycle(managerDb, "farm", "pond-denied", "Pond 1"));

    await seed([
      ["users/mgr", { email: "mgr@example.invalid", companyId: "farm", role: "manager", permissionOverrides: { managePonds: true } }],
    ]);

    const overriddenManagerDb = env.authenticatedContext("mgr", {
      cv: 1,
      cid: "farm",
      co: false,
      rl: "manager",
      po: { managePonds: true },
      susp: false,
      sva: 0,
      auth_time: 1000,
    }).firestore();

    await assertSucceeds(startRegisteredCycle(overriddenManagerDb, "farm", "pond-allowed", "Pond 1"));

    // Immediate revocation when demoted or permission override removed in Firestore despite stale JWT claims:
    await seed([
      ["users/mgr", { email: "mgr@example.invalid", companyId: "farm", role: "technician", permissionOverrides: { manageFinance: false } }],
    ]);
    await assertFails(setDoc(doc(managerDb, "companies/farm/expenses/exp-revoked"), {
      companyId: "farm",
      reference: "MANUAL-3",
      amount: 900,
    }));

    // Immediate revocation when removed from company in Firestore despite stale cid JWT claim:
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner"], businessSize: "medium" }],
      ["users/mgr", { email: "mgr@example.invalid", companyId: null, role: null }],
    ]);
    await assertFails(getDoc(doc(managerDb, "companies/farm/expenses/exp-1")));
  });

  test("wrong-company user with cv:1 claims is denied access to another farm", async () => {
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner"], businessSize: "medium" }],
      ["companies/farm/ponds/pond-1", { pondName: "Pond 1" }],
      ["companies/farm/billing/current", { planId: "free" }],
      ["companies/farm/summaries/dashboard", { unreadNotificationCount: 0 }],
      ["companies/farm/expenses/exp-1", { amount: 100 }],
    ]);

    const intruderDb = env.authenticatedContext("other-owner", {
      cv: 1,
      cid: "other",
      co: true,
      rl: "owner",
      susp: false,
      sva: 0,
      auth_time: 1000,
    }).firestore();

    await assertFails(getDoc(doc(intruderDb, "companies/farm")));
    await assertFails(getDoc(doc(intruderDb, "companies/farm/ponds/pond-1")));
    await assertFails(getDoc(doc(intruderDb, "companies/farm/billing/current")));
    await assertFails(getDoc(doc(intruderDb, "companies/farm/summaries/dashboard")));
    await assertFails(getDoc(doc(intruderDb, "companies/farm/expenses/exp-1")));
    await assertFails(setDoc(doc(intruderDb, "companies/farm/expenses/exp-evil"), { amount: 1 }));
  });

  test("live Firestore suspension denies immediately even with stale susp:false token, and restored user is not locked out by stale susp:true token", async () => {
    await seed([
      ["users/owner", { email: "owner@example.invalid", companyId: "farm", role: "owner", founderAccessSuspended: true }],
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner"] }],
      ["companies/farm/summaries/dashboard", { operationalSummaryVersion: 1 }],
    ]);

    const staleActiveTokenDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: false,
      sva: 0,
      auth_time: 5000,
    }).firestore();

    await assertFails(getDoc(doc(staleActiveTokenDb, "companies/farm")));
    await assertFails(getDoc(doc(staleActiveTokenDb, "companies/farm/summaries/dashboard")));
    await assertFails(getDoc(doc(staleActiveTokenDb, "users/owner")));

    // Once restored in Firestore, stale susp:true token must not lock the user out for 1 hour:
    await seed([
      ["users/owner", { email: "owner@example.invalid", companyId: "farm", role: "owner", founderAccessSuspended: false }],
    ]);
    const staleSuspendedTokenDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: true,
      sva: 0,
      auth_time: 5000,
    }).firestore();

    await assertSucceeds(getDoc(doc(staleSuspendedTokenDb, "users/owner")));
    await assertSucceeds(getDoc(doc(staleSuspendedTokenDb, "companies/farm")));
    await assertSucceeds(getDoc(doc(staleSuspendedTokenDb, "companies/farm/summaries/dashboard")));
  });

  test("stale session with sva > auth_time is denied and fresh session with auth_time > sva is allowed", async () => {
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner"] }],
      ["companies/farm/summaries/dashboard", { operationalSummaryVersion: 1 }],
    ]);

    const staleDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: false,
      sva: 2000,
      auth_time: 1000,
    }).firestore();

    const exactBoundaryDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: false,
      sva: 2000,
      auth_time: 2000,
    }).firestore();

    const freshDb = env.authenticatedContext("owner", {
      cv: 1,
      cid: "farm",
      co: true,
      rl: "owner",
      susp: false,
      sva: 2000,
      auth_time: 3000,
    }).firestore();

    await assertFails(getDoc(doc(staleDb, "companies/farm/summaries/dashboard")));
    await assertFails(getDoc(doc(exactBoundaryDb, "companies/farm/summaries/dashboard")));
    await assertSucceeds(getDoc(doc(freshDb, "companies/farm/summaries/dashboard")));
  });

  test("waterObservations read uses direct blockId for assigned technician and denies unassigned block", async () => {
    await seed([
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner", "tech-1"], businessSize: "enterprise" }],
      ["companies/farm/blocks/block-a", { assignedTechnicianId: "tech-1" }],
      ["companies/farm/blocks/block-b", { assignedTechnicianId: "tech-2" }],
      // Direct blockId observation without requiring parent pond document to exist:
      ["companies/farm/waterObservations/obs-assigned", { pondId: "missing-pond", blockId: "block-a", field: "doMorning", value: 6.2 }],
      ["companies/farm/waterObservations/obs-unassigned", { pondId: "missing-pond", blockId: "block-b", field: "doMorning", value: 5.1 }],
      // Legacy observation without blockId falls back to parent pond document:
      ["companies/farm/ponds/pond-legacy-a", { pondName: "Legacy A", blockId: "block-a" }],
      ["companies/farm/ponds/pond-legacy-b", { pondName: "Legacy B", blockId: "block-b" }],
      ["companies/farm/waterObservations/obs-legacy-assigned", { pondId: "pond-legacy-a", field: "doMorning", value: 6.0 }],
      ["companies/farm/waterObservations/obs-legacy-unassigned", { pondId: "pond-legacy-b", field: "doMorning", value: 4.8 }],
    ]);

    const techDb = env.authenticatedContext("tech-1", {
      cv: 1,
      cid: "farm",
      co: false,
      rl: "technician",
      susp: false,
      sva: 0,
      auth_time: 1000,
    }).firestore();

    await assertSucceeds(getDoc(doc(techDb, "companies/farm/waterObservations/obs-assigned")));
    await assertFails(getDoc(doc(techDb, "companies/farm/waterObservations/obs-unassigned")));
    await assertSucceeds(getDoc(doc(techDb, "companies/farm/waterObservations/obs-legacy-assigned")));
    await assertFails(getDoc(doc(techDb, "companies/farm/waterObservations/obs-legacy-unassigned")));
  });

  test("unstamped legacy users seamlessly fall back to Firestore user and company documents", async () => {
    await seed([
      ["users/legacy-mgr", { email: "legacy@example.invalid", companyId: "farm", role: "manager" }],
      ["companies/farm", { ownerId: "owner", teamMembers: ["owner", "legacy-mgr"] }],
      ["companies/farm/summaries/dashboard", { operationalSummaryVersion: 1 }],
    ]);

    const legacyDb = env.authenticatedContext("legacy-mgr", {
      email: "legacy@example.invalid",
    }).firestore();

    await assertSucceeds(getDoc(doc(legacyDb, "companies/farm")));
    await assertSucceeds(getDoc(doc(legacyDb, "companies/farm/summaries/dashboard")));
  });
}
