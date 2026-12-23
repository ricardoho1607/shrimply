#!/usr/bin/env node
"use strict";

const { createRequire } = require("node:module");
const path = require("node:path");

const functionsRequire = createRequire(
  path.resolve(__dirname, "../functions/package.json"),
);
const { getApps, initializeApp } = functionsRequire("firebase-admin/app");
const { getAuth } = functionsRequire("firebase-admin/auth");
const { FieldPath, getFirestore } = functionsRequire("firebase-admin/firestore");

const {
  runWithConcurrency,
  syncSingleUserClaims,
} = require("../functions/authClaims");

const DEFAULT_PROJECT_ID = "investashrimp-5d9e5";
const DEFAULT_CONCURRENCY = 10;
const DEFAULT_PAGE_SIZE = 200;
const COMPANY_BATCH_SIZE = 100;

const parseArgs = (argv) => {
  const apply = argv.includes("--apply");
  const dryRunFlag = argv.includes("--dry-run");
  if (apply && dryRunFlag) {
    throw new Error("Pass either --dry-run or --apply, not both.");
  }
  const projectArg = argv
    .find((arg) => arg.startsWith("--project="))
    ?.slice("--project=".length)
    ?.trim();
  const projectId =
    projectArg || process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const limitArg = argv
    .find((arg) => arg.startsWith("--limit="))
    ?.slice("--limit=".length);
  const maxUsers = limitArg ? Number.parseInt(limitArg, 10) : Infinity;
  if (limitArg && (!Number.isFinite(maxUsers) || maxUsers <= 0)) {
    throw new Error("--limit must be a positive integer.");
  }
  return {
    apply,
    dryRun: !apply,
    projectId,
    maxUsers,
  };
};

const prefetchCompanies = async (db, companyCache, companyIds) => {
  const missing = [];
  for (const companyId of companyIds) {
    if (companyId && !companyCache.has(companyId)) {
      companyCache.set(companyId, null);
      missing.push(companyId);
    }
  }
  for (let i = 0; i < missing.length; i += COMPANY_BATCH_SIZE) {
    const chunk = missing.slice(i, i + COMPANY_BATCH_SIZE);
    const refs = chunk.map((id) => db.collection("companies").doc(id));
    const snaps = await db.getAll(...refs);
    for (let j = 0; j < chunk.length; j += 1) {
      const snap = snaps[j];
      companyCache.set(chunk[j], snap && snap.exists ? snap.data() : null);
    }
  }
};

const runBackfill = async ({
  db,
  auth,
  apply = false,
  concurrency = DEFAULT_CONCURRENCY,
  pageSize = DEFAULT_PAGE_SIZE,
  maxUsers = Infinity,
}) => {
  const companyCache = new Map();
  const summary = {
    mode: apply ? "apply" : "dry-run",
    scanned: 0,
    updated: 0,
    wouldUpdate: 0,
    unchanged: 0,
    skippedAuthNotFound: 0,
    errors: 0,
    errorSamples: [],
  };

  let cursor = null;
  while (summary.scanned < maxUsers) {
    const remaining = Number.isFinite(maxUsers)
      ? Math.min(pageSize, maxUsers - summary.scanned)
      : pageSize;
    let query = db
      .collection("users")
      .orderBy(FieldPath.documentId())
      .limit(remaining);
    if (cursor) {
      query = query.startAfter(cursor);
    }

    const page = await query.get();
    if (page.empty) break;

    const entries = page.docs.map((docSnap) => ({
      uid: docSnap.id,
      userData: docSnap.data() || {},
    }));

    const referencedCompanyIds = new Set();
    for (const { userData } of entries) {
      if (typeof userData.companyId === "string" && userData.companyId.trim()) {
        referencedCompanyIds.add(userData.companyId.trim());
      }
    }
    await prefetchCompanies(db, companyCache, referencedCompanyIds);

    const pageResults = await runWithConcurrency(
      entries,
      concurrency,
      async ({ uid, userData }) => {
        try {
          const result = await syncSingleUserClaims(uid, {
            db,
            auth,
            userData,
            companyCache,
            dryRun: !apply,
          });
          return { ok: true, result };
        } catch (error) {
          return {
            ok: false,
            uid,
            code: error?.code || "unknown",
            message: error?.message || "Unexpected error",
          };
        }
      },
    );

    for (const entry of pageResults) {
      summary.scanned += 1;
      if (!entry.ok) {
        summary.errors += 1;
        if (summary.errorSamples.length < 20) {
          summary.errorSamples.push({
            uidPrefix: String(entry.uid || "").slice(0, 8),
            code: entry.code,
          });
        }
        continue;
      }
      const { result } = entry;
      if (result.skipped === "auth-not-found") {
        summary.skippedAuthNotFound += 1;
      } else if (result.skipped === "unchanged") {
        summary.unchanged += 1;
      } else if (result.updated) {
        if (apply) summary.updated += 1;
        else summary.wouldUpdate += 1;
      }
    }

    cursor = page.docs[page.docs.length - 1];
    if (page.docs.length < remaining) break;
  }

  return summary;
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  if (getApps().length === 0) {
    initializeApp({ projectId: options.projectId });
  }
  const db = getFirestore();
  const auth = getAuth();
  const summary = await runBackfill({
    db,
    auth,
    apply: options.apply,
    maxUsers: options.maxUsers,
  });
  console.log(
    JSON.stringify(
      {
        projectId: options.projectId,
        ...summary,
      },
      null,
      2,
    ),
  );
  if (summary.errors > 0) {
    process.exitCode = 1;
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error("Backfill failed:", error?.code || error?.message || "unknown");
    process.exitCode = 1;
  });
}

module.exports = {
  parseArgs,
  prefetchCompanies,
  runBackfill,
};
