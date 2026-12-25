"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createOperationService, groupCommands } = require("./orsonOperations");
const { planCommands } = require("./orsonCommandPlan");
const { authorizeAgent } = require("./orsonActionAuth");

const delay = (ms) =>
  ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();

function createMockFirestore(initialDocs, options = {}) {
  const {
    rttMs = 0,
    supportGetAll = true,
    onTransactionCommit = null,
    onTransactionRead = null,
  } = options;
  const store = new Map();
  for (const [docPath, value] of Object.entries(initialDocs)) {
    store.set(docPath, JSON.parse(JSON.stringify(value)));
  }
  const stats = {
    rpcCalls: 0,
    docReads: 0,
    docWrites: 0,
    transactions: 0,
    getAllCalls: 0,
    singleGetCalls: 0,
  };
  let txSeq = 0;
  let txLock = Promise.resolve();

  function makeSnap(docPath) {
    const exists = store.has(docPath);
    const data = exists
      ? JSON.parse(JSON.stringify(store.get(docPath)))
      : undefined;
    const id = docPath.split("/").at(-1);
    return {
      id,
      exists,
      data: () => data,
      ref: makeDocRef(docPath),
    };
  }

  function makeDocRef(docPath) {
    return {
      path: docPath,
      id: docPath.split("/").at(-1),
      collection(name) {
        return makeColRef(`${docPath}/${name}`);
      },
      async get() {
        stats.rpcCalls += 1;
        stats.singleGetCalls += 1;
        stats.docReads += 1;
        await delay(rttMs);
        return makeSnap(docPath);
      },
    };
  }

  function makeColRef(colPath, filters = []) {
    return {
      path: colPath,
      id: colPath.split("/").at(-1),
      doc(id) {
        return makeDocRef(`${colPath}/${id}`);
      },
      where(field, op, value) {
        return makeQueryRef(colPath, [...filters, { field, op, value }]);
      },
      async get() {
        stats.rpcCalls += 1;
        await delay(rttMs);
        return readCollection(colPath, filters);
      },
    };
  }

  function makeQueryRef(colPath, filters) {
    return {
      where(field, op, value) {
        return makeQueryRef(colPath, [...filters, { field, op, value }]);
      },
      async get() {
        stats.rpcCalls += 1;
        await delay(rttMs);
        return readCollection(colPath, filters);
      },
    };
  }

  function readCollection(colPath, filters) {
    const prefix = `${colPath}/`;
    const docs = [];
    for (const [key, val] of store.entries()) {
      if (!key.startsWith(prefix) || key.slice(prefix.length).includes("/")) {
        continue;
      }
      const matches = filters.every(
        (f) => f.op === "==" && val && val[f.field] === f.value,
      );
      if (matches) docs.push(makeSnap(key));
    }
    stats.docReads += docs.length;
    return { docs, size: docs.length, empty: docs.length === 0 };
  }

  const db = {
    stats,
    store,
    collection(name) {
      return makeColRef(name);
    },
    doc(docPath) {
      return makeDocRef(docPath);
    },
    async runTransaction(fn) {
      const execute = async () => {
        const currentTx = ++txSeq;
        stats.transactions += 1;
        const pendingWrites = [];
        const tx = {
          async get(ref) {
            if (onTransactionRead) await onTransactionRead({ txSeq: currentTx, ref });
            if (typeof ref.doc === "function" || typeof ref.where === "function") {
              return ref.get();
            }
            stats.rpcCalls += 1;
            stats.singleGetCalls += 1;
            stats.docReads += 1;
            await delay(rttMs);
            return makeSnap(ref.path);
          },
          set(ref, data, opts) {
            pendingWrites.push({
              type: "set",
              path: ref.path,
              data: JSON.parse(JSON.stringify(data)),
              merge: Boolean(opts?.merge),
            });
          },
          update(ref, data) {
            pendingWrites.push({
              type: "update",
              path: ref.path,
              data: JSON.parse(JSON.stringify(data)),
            });
          },
          delete(ref) {
            pendingWrites.push({ type: "delete", path: ref.path });
          },
        };
        if (supportGetAll) {
          tx.getAll = async (...refs) => {
            if (onTransactionRead) await onTransactionRead({ txSeq: currentTx, refs });
            stats.rpcCalls += 1;
            stats.getAllCalls += 1;
            stats.docReads += refs.length;
            await delay(rttMs);
            return refs.map((r) => makeSnap(r.path));
          };
        }
        const result = await fn(tx);
        if (pendingWrites.length > 0) {
          if (onTransactionCommit) {
            await onTransactionCommit({ txSeq: currentTx, pendingWrites });
          }
          stats.rpcCalls += 1;
          stats.docWrites += pendingWrites.length;
          await delay(rttMs);
          for (const w of pendingWrites) {
            if (w.type === "delete") {
              store.delete(w.path);
            } else if (w.type === "update" || w.merge) {
              store.set(w.path, { ...(store.get(w.path) || {}), ...w.data });
            } else {
              store.set(w.path, w.data);
            }
          }
        }
        return result;
      };
      // Serialize commits like real Firestore optimistic concurrency control
      const next = txLock.then(execute, execute);
      txLock = next.catch(() => {});
      return next;
    },
  };

  if (supportGetAll) {
    db.getAll = async (...refs) => {
      stats.rpcCalls += 1;
      stats.getAllCalls += 1;
      stats.docReads += refs.length;
      await delay(rttMs);
      return refs.map((r) => makeSnap(r.path));
    };
  }

  return db;
}

function buildFarmDataset(numPonds, overrides = {}) {
  const docs = {
    "companies/c1": {
      ownerId: "u1",
      teamMembers: ["u1", "tech-1"],
      companyName: "Test Farm",
      timeZone: "Asia/Jakarta",
      currency: "IDR",
      businessSize: "enterprise",
      ...(overrides.company || {}),
    },
    "users/u1": { companyId: "c1", role: "owner", name: "Owner" },
    "users/tech-1": { companyId: "c1", role: "technician", name: "Tech" },
    "companies/c1/blocks/b1": { assignedTechnicianId: "tech-1" },
    "companies/c1/feeds/feed-1": {
      feedName: "Starter 01",
      unit: "kg",
      totalStock: overrides.feedStock ?? 5000,
      totalCost: overrides.feedCost ?? 90000000,
      costPerUnit: 18000,
      averageCost: 18000,
      usageHistory: [],
      stockInHistory: [
        {
          id: "si-1",
          date: "2026-01-01",
          quantity: overrides.feedStock ?? 5000,
          remainingQuantity: overrides.feedStock ?? 5000,
          price: 18000,
          unitPrice: 18000,
        },
      ],
    },
    "companies/c1/additives/add-1": {
      additiveName: "Probiotic Plus",
      unit: "kg",
      totalStock: overrides.additiveStock ?? 500,
      totalCost: overrides.additiveCost ?? 25000000,
      usageHistory: [],
      stockInHistory: [],
    },
  };
  for (let i = 1; i <= numPonds; i++) {
    docs[`companies/c1/ponds/pond-${i}`] = {
      pondName: `Pond ${i}`,
      blockId: i === 1 ? "b1" : "b2",
      pondArea: 1000,
      cycleId: "cyc-1",
      pondCycleId: `pc-${i}`,
      cycleStatus: "active",
      cycleStartedAt: "2026-01-01",
      docStart: "2026-01-01",
      initialPopulation: 100000,
      initialWeight: 0.5,
      samplings: [],
      mortalityRecords: [],
      totalHarvestedPopulation: 0,
      totalHarvestedBiomass: 0,
    };
  }
  return docs;
}

function buildFeedingCommands(numPonds, qtyPerPond = 25) {
  const commands = [];
  for (let i = 1; i <= numPonds; i++) {
    commands.push({
      id: `row-${i}`,
      type: "record_feeding",
      pondId: `pond-${i}`,
      date: "2026-02-10",
      values: { feedingResponse: "normal" },
      allocations: [{ inventoryFeedId: "feed-1", quantityKg: qtyPerPond }],
    });
  }
  return commands;
}

function stripTimestamps(value) {
  return JSON.parse(
    JSON.stringify(value, (key, val) => {
      if (
        [
          "savedAt",
          "createdAt",
          "updatedAt",
          "expiresAt",
          "lastUpdated",
          "recordedAt",
          "timestamp",
        ].includes(key)
      ) {
        return "<ts>";
      }
      return val;
    }),
  );
}

// Reference sequential baseline confirm (reproduces original pre-optimization behavior)
async function runSequentialBaseline(db, { uid, companyId, operationId, commands }) {
  const svc = createOperationService(db);
  const prep = await svc.prepare({ uid, companyId, operationId, commands });
  const selectedRowIds = prep.rows
    .filter((r) => r.valid)
    .map((r) => r.command.id);
  const opRef = db
    .collection("companies")
    .doc(companyId)
    .collection("orsonOperations")
    .doc(operationId);
  const groups = groupCommands(
    prep.rows.filter((r) => r.valid).map((r) => r.command),
  );
  // Commit each group in its own isolated transaction, matching original baseline logic
  const opDoc = (await opRef.get()).data();
  const groupRecords = [];
  for (const cmds of groups) {
    const auth = await authorizeAgent(db, uid, companyId);
    const plan = await planCommands({ auth, commands: cmds, operationId });
    groupRecords.push({
      id: require("./orsonCommandPlan").hash(cmds.map((c) => c.id)).slice(0, 32),
      commands: cmds,
      basis: plan.basis,
    });
  }
  await db.runTransaction(async (tx) => {
    const op = (await tx.get(opRef)).data();
    tx.set(opRef, {
      ...op,
      selectionHash: require("./orsonCommandPlan").hash([...selectedRowIds].sort()),
      groups: groupRecords,
    });
  });
  for (const group of groupRecords) {
    try {
      await db.runTransaction(async (tx) => {
        const auth = await authorizeAgent(db, uid, companyId, tx);
        const op = (await tx.get(opRef)).data();
        const plan = await planCommands({
          auth,
          commands: group.commands,
          operationId,
          transaction: tx,
        });
        if (plan.basis !== group.basis) {
          throw Object.assign(
            new Error("Records changed since review. Refresh the remaining entries."),
            { code: "aborted" },
          );
        }
        for (const write of plan.writes) {
          const target = auth.base.collection(write.collection).doc(write.id);
          if (write.delete) tx.delete(target);
          else tx.set(target, write.values, { merge: !write.replace });
        }
        const receipt = {
          groupId: group.id,
          rowIds: group.commands.map((c) => c.id),
          status: "saved",
          message: `Saved ${group.commands.length} ${group.commands.length === 1 ? "entry" : "entries"}.`,
          links: plan.links,
          savedAt: Date.now(),
        };
        const receipts = [
          ...(op.receipts || []).filter((r) => r.groupId !== group.id),
          receipt,
        ];
        tx.update(opRef, {
          receipts,
          state: op.rows.every((row) =>
            receipts.some(
              (r) => r.status === "saved" && r.rowIds.includes(row.command.id),
            ),
          )
            ? "completed"
            : "partial",
          updatedAt: Date.now(),
        });
      });
    } catch (error) {
      await db.runTransaction(async (tx) => {
        const op = (await tx.get(opRef)).data();
        tx.update(opRef, {
          state: "partial",
          receipts: [
            ...(op.receipts || []).filter((r) => r.groupId !== group.id),
            {
              groupId: group.id,
              rowIds: group.commands.map((c) => c.id),
              status: "failed",
              message: error.code
                ? error.message
                : "Unable to save this entry. Check its status before retrying.",
            },
          ],
        });
      });
    }
  }
  const conf = await svc.get({ uid, companyId, operationId });
  return { prep, conf, opDoc };
}

for (const batchSize of [1, 20, 30]) {
  test(`batch size ${batchSize}: identical domain state and receipts with bounded RPCs (<= 10)`, async () => {
    const docs = buildFarmDataset(batchSize);
    const commands = buildFeedingCommands(batchSize, 25);

    const optDb = createMockFirestore(docs, { rttMs: 0 });
    const svc = createOperationService(optDb);
    const prep = await svc.prepare({
      uid: "u1",
      companyId: "c1",
      operationId: `op-${batchSize}`,
      commands,
    });
    assert.equal(prep.rows.length, batchSize);
    assert.ok(prep.rows.every((r) => r.valid));
    const conf = await svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: `op-${batchSize}`,
      revision: prep.revision,
      selectedRowIds: commands.map((c) => c.id),
    });

    const baseDb = createMockFirestore(docs, { rttMs: 0 });
    const baseline = await runSequentialBaseline(baseDb, {
      uid: "u1",
      companyId: "c1",
      operationId: `op-${batchSize}`,
      commands,
    });

    // Exact functional equivalence on feed stock, usageHistory, ponds, and receipts
    assert.deepEqual(
      stripTimestamps(optDb.store.get("companies/c1/feeds/feed-1")),
      stripTimestamps(baseDb.store.get("companies/c1/feeds/feed-1")),
    );
    assert.equal(
      optDb.store.get("companies/c1/feeds/feed-1").totalStock,
      5000 - batchSize * 25,
    );
    assert.equal(
      optDb.store.get("companies/c1/feeds/feed-1").usageHistory.length,
      batchSize,
    );
    for (let i = 1; i <= batchSize; i++) {
      assert.deepEqual(
        stripTimestamps(optDb.store.get(`companies/c1/ponds/pond-${i}`)),
        stripTimestamps(baseDb.store.get(`companies/c1/ponds/pond-${i}`)),
      );
    }
    assert.deepEqual(stripTimestamps(conf), stripTimestamps(baseline.conf));
    assert.equal(conf.state, "completed");
    assert.equal(conf.receipts.length, batchSize);

    // Bounded RPC & transaction assertions (original baseline needed 291 to 431 RPCs and 22 to 32 txs)
    assert.ok(
      optDb.stats.rpcCalls <= 10,
      `Expected <= 10 RPCs for ${batchSize}-row batch, got ${optDb.stats.rpcCalls}`,
    );
    assert.equal(optDb.stats.rpcCalls, 5);
    assert.equal(optDb.stats.transactions, 2);
    assert.equal(optDb.stats.singleGetCalls, 0);
  });
}

test("mixed 30-row batch (feeding, water quality, sampling, mortality, additive treatment) matches sequential baseline", async () => {
  const docs = buildFarmDataset(10);
  const commands = [];
  for (let i = 1; i <= 6; i++) {
    commands.push({
      id: `feed-${i}`,
      type: "record_feeding",
      pondId: `pond-${i}`,
      date: "2026-02-10",
      values: { feedingResponse: "normal" },
      allocations: [{ inventoryFeedId: "feed-1", quantityKg: 15 }],
    });
    commands.push({
      id: `wq-${i}`,
      type: "upsert_water_quality",
      pondId: `pond-${i}`,
      date: "2026-02-10",
      values: { phMorning: 7.8, doMorning: 5.5 },
    });
    commands.push({
      id: `samp-${i}`,
      type: "record_sampling",
      pondId: `pond-${i}`,
      date: "2026-02-10",
      values: { mbw: 11.5, feed: 15 },
    });
    commands.push({
      id: `mort-${i}`,
      type: "record_mortality",
      pondId: `pond-${i}`,
      date: "2026-02-10",
      values: {
        count: 25,
        observationType: "estimated_total",
        notes: "Routine check",
      },
    });
    commands.push({
      id: `treat-${i}`,
      type: "apply_pond_treatment",
      pondId: `pond-${i}`,
      itemType: "additive",
      itemId: "add-1",
      date: "2026-02-10",
      values: { quantity: 2, unit: "kg", notes: "Probiotic dose" },
    });
  }
  assert.equal(commands.length, 30);

  const optDb = createMockFirestore(docs);
  const svc = createOperationService(optDb);
  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-mixed",
    commands,
  });
  assert.ok(prep.rows.every((r) => r.valid));
  const conf = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-mixed",
    revision: prep.revision,
    selectedRowIds: commands.map((c) => c.id),
  });

  const baseDb = createMockFirestore(docs);
  const baseline = await runSequentialBaseline(baseDb, {
    uid: "u1",
    companyId: "c1",
    operationId: "op-mixed",
    commands,
  });

  assert.equal(conf.state, "completed");
  assert.deepEqual(stripTimestamps(conf), stripTimestamps(baseline.conf));
  assert.deepEqual(
    stripTimestamps(optDb.store.get("companies/c1/feeds/feed-1")),
    stripTimestamps(baseDb.store.get("companies/c1/feeds/feed-1")),
  );
  assert.deepEqual(
    stripTimestamps(optDb.store.get("companies/c1/additives/add-1")),
    stripTimestamps(baseDb.store.get("companies/c1/additives/add-1")),
  );
  for (let i = 1; i <= 6; i++) {
    assert.deepEqual(
      stripTimestamps(optDb.store.get(`companies/c1/ponds/pond-${i}`)),
      stripTimestamps(baseDb.store.get(`companies/c1/ponds/pond-${i}`)),
    );
  }
  assert.equal(optDb.stats.rpcCalls, 5);
  assert.equal(optDb.stats.transactions, 2);
});

test("partial-failure fallback: insufficient shared feed stock mid-batch produces exact baseline partial receipts", async () => {
  const docs = buildFarmDataset(4, { feedStock: 100, feedCost: 1800000 });
  const commands = buildFeedingCommands(4, 40); // Total 160 kg > 100 kg; pond-1 & pond-2 succeed (80 kg), pond-3 & pond-4 fail

  const optDb = createMockFirestore(docs);
  const svc = createOperationService(optDb);
  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-partial-stock",
    commands,
  });
  assert.ok(prep.rows.every((r) => r.valid));
  const conf = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-partial-stock",
    revision: prep.revision,
    selectedRowIds: commands.map((c) => c.id),
  });

  const baseDb = createMockFirestore(docs);
  const baseline = await runSequentialBaseline(baseDb, {
    uid: "u1",
    companyId: "c1",
    operationId: "op-partial-stock",
    commands,
  });

  assert.equal(conf.state, "partial");
  assert.equal(conf.receipts.filter((r) => r.status === "saved").length, 2);
  assert.equal(conf.receipts.filter((r) => r.status === "failed").length, 2);
  assert.deepEqual(stripTimestamps(conf), stripTimestamps(baseline.conf));
  assert.deepEqual(
    stripTimestamps(optDb.store.get("companies/c1/feeds/feed-1")),
    stripTimestamps(baseDb.store.get("companies/c1/feeds/feed-1")),
  );
  assert.equal(optDb.store.get("companies/c1/feeds/feed-1").totalStock, 20);
  assert.equal(optDb.store.get("companies/c1/ponds/pond-1").samplings.length, 1);
  assert.equal(optDb.store.get("companies/c1/ponds/pond-2").samplings.length, 1);
  assert.equal(optDb.store.get("companies/c1/ponds/pond-3").samplings.length, 0);
  assert.equal(optDb.store.get("companies/c1/ponds/pond-4").samplings.length, 0);

  // Retrying confirm on the partial op must not double-deduct already-saved ponds
  const retried = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-partial-stock",
    revision: prep.revision,
    selectedRowIds: commands.map((c) => c.id),
  });
  assert.equal(retried.state, "partial");
  assert.equal(optDb.store.get("companies/c1/feeds/feed-1").totalStock, 20);
  assert.equal(optDb.store.get("companies/c1/feeds/feed-1").usageHistory.length, 2);
});

test("missing or unauthorized pond rejects with permission-denied and leaves store untouched", async () => {
  const docs = buildFarmDataset(2);
  const db = createMockFirestore(docs);
  const svc = createOperationService(db);

  await assert.rejects(
    svc.prepare({
      uid: "u1",
      companyId: "c1",
      operationId: "op-missing-pond",
      commands: [
        {
          id: "row-1",
          type: "record_feeding",
          pondId: "pond-missing",
          date: "2026-02-10",
          values: {},
          allocations: [{ inventoryFeedId: "feed-1", quantityKg: 10 }],
        },
      ],
    }),
    /unavailable or outside your assigned scope/i,
  );
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 5000);

  // Enterprise technician denied on unassigned block pond-2
  await assert.rejects(
    svc.prepare({
      uid: "tech-1",
      companyId: "c1",
      operationId: "op-denied-pond",
      commands: [
        {
          id: "row-1",
          type: "record_sampling",
          pondId: "pond-2",
          date: "2026-02-10",
          values: { mbw: 10, feed: 20 },
        },
      ],
    }),
    /outside your assigned scope/i,
  );

  // Pond deleted between prepare and confirm rejects cleanly with 0 writes
  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-deleted-midway",
    commands: buildFeedingCommands(2, 20),
  });
  db.store.delete("companies/c1/ponds/pond-2");
  await assert.rejects(
    svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: "op-deleted-midway",
      revision: prep.revision,
      selectedRowIds: ["row-1", "row-2"],
    }),
    /unavailable or outside your assigned scope/i,
  );
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 5000);
  assert.equal(db.store.get("companies/c1/ponds/pond-1").samplings.length, 0);
});

test("transaction contention on multi-group commit falls back cleanly to per-group transactions", async () => {
  const docs = buildFarmDataset(5);
  const commands = buildFeedingCommands(5, 20);
  let injectedContention = false;

  const db = createMockFirestore(docs, {
    onTransactionCommit: async ({ pendingWrites }) => {
      // Fail the first multi-group optimistic commit with Firestore ABORTED (code 10)
      if (!injectedContention && pendingWrites.length > 3) {
        injectedContention = true;
        const err = new Error("10 ABORTED: Too much contention on these documents.");
        err.code = 10;
        throw err;
      }
    },
  });

  const svc = createOperationService(db);
  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-contention",
    commands,
  });
  const conf = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-contention",
    revision: prep.revision,
    selectedRowIds: commands.map((c) => c.id),
  });

  assert.equal(injectedContention, true);
  assert.equal(conf.state, "completed");
  assert.equal(conf.receipts.filter((r) => r.status === "saved").length, 5);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4900);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").usageHistory.length, 5);
});

test("duplicate and concurrent confirms are idempotent and deduct feed once", async () => {
  const docs = buildFarmDataset(10);
  const commands = buildFeedingCommands(10, 25);
  const db = createMockFirestore(docs, { rttMs: 2 });
  const svc = createOperationService(db);

  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-concurrent",
    commands,
  });
  const selectedRowIds = commands.map((c) => c.id);

  const [first, second] = await Promise.all([
    svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: "op-concurrent",
      revision: prep.revision,
      selectedRowIds,
    }),
    svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: "op-concurrent",
      revision: prep.revision,
      selectedRowIds,
    }),
  ]);

  assert.equal(first.state, "completed");
  assert.equal(second.state, "completed");
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4750);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").usageHistory.length, 10);

  const writesBeforeRepeat = db.stats.docWrites;
  const third = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-concurrent",
    revision: prep.revision,
    selectedRowIds,
  });
  assert.equal(third.state, "completed");
  assert.equal(db.stats.docWrites, writesBeforeRepeat);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4750);

  // Confirming with a different selection on an already-bound op still rejects
  await assert.rejects(
    svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: "op-concurrent",
      revision: prep.revision,
      selectedRowIds: ["row-1"],
    }),
    /different selection/i,
  );
});

test("partial selection saves only selected rows with state=partial and supports revising remaining rows", async () => {
  const docs = buildFarmDataset(3);
  const commands = buildFeedingCommands(3, 20);
  const db = createMockFirestore(docs);
  const svc = createOperationService(db);

  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-subset",
    commands,
  });
  const partial = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-subset",
    revision: prep.revision,
    selectedRowIds: ["row-1", "row-2"],
  });
  assert.equal(partial.state, "partial");
  assert.equal(partial.receipts.filter((r) => r.status === "saved").length, 2);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4960);
  assert.equal(db.store.get("companies/c1/ponds/pond-3").samplings.length, 0);

  const revised = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-subset",
    revision: partial.revision,
    commands: [commands[2]],
  });
  const done = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-subset",
    revision: revised.revision,
    selectedRowIds: ["row-3"],
  });
  assert.equal(done.state, "completed");
  assert.equal(done.receipts.filter((r) => r.status === "saved").length, 3);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4940);
  assert.equal(db.store.get("companies/c1/ponds/pond-3").samplings.length, 1);
});

test("fallback works cleanly when mock transaction lacks getAll()", async () => {
  const docs = buildFarmDataset(5);
  const commands = buildFeedingCommands(5, 10);
  const db = createMockFirestore(docs, { supportGetAll: false });
  const svc = createOperationService(db);

  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-no-getall",
    commands,
  });
  const conf = await svc.confirm({
    uid: "u1",
    companyId: "c1",
    operationId: "op-no-getall",
    revision: prep.revision,
    selectedRowIds: commands.map((c) => c.id),
  });
  assert.equal(conf.state, "completed");
  assert.equal(db.stats.getAllCalls, 0);
  assert.equal(db.stats.transactions, 2);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 4950);
});

test("dropped and slow Firestore errors propagate cleanly without leaking partial writes", async () => {
  const docs = buildFarmDataset(5);
  const commands = buildFeedingCommands(5, 20);
  let failNextCommit = false;
  const db = createMockFirestore(docs, {
    rttMs: 5,
    onTransactionCommit: async () => {
      if (failNextCommit) {
        const err = new Error("14 UNAVAILABLE: Connection dropped");
        err.code = 14;
        throw err;
      }
    },
  });
  const svc = createOperationService(db);
  const prep = await svc.prepare({
    uid: "u1",
    companyId: "c1",
    operationId: "op-dropped",
    commands,
  });
  failNextCommit = true;
  const txCountBefore = db.stats.transactions;
  await assert.rejects(
    svc.confirm({
      uid: "u1",
      companyId: "c1",
      operationId: "op-dropped",
      revision: prep.revision,
      selectedRowIds: commands.map((c) => c.id),
    }),
    /Connection dropped/i,
  );
  // Non-contention commit error must fail fast (no fallback storm) and leave store untouched
  assert.equal(db.stats.transactions, txCountBefore + 1);
  assert.equal(db.store.get("companies/c1/feeds/feed-1").totalStock, 5000);
  assert.equal(db.store.get("companies/c1/ponds/pond-1").samplings.length, 0);
});

test("planCommands honors optional preloadedDocs cache without mutating caller cache", async () => {
  const docs = buildFarmDataset(2);
  const db = createMockFirestore(docs);
  const auth = await authorizeAgent(db, "u1", "c1");
  const readsBefore = db.stats.docReads;

  const preloadedDocs = new Map([
    ["ponds/pond-1", { ...docs["companies/c1/ponds/pond-1"], id: "pond-1" }],
    ["ponds/pond-2", { ...docs["companies/c1/ponds/pond-2"], id: "pond-2" }],
    ["feeds/feed-1", { ...docs["companies/c1/feeds/feed-1"], id: "feed-1" }],
  ]);

  const plan1 = await planCommands({
    auth,
    commands: [buildFeedingCommands(2, 25)[0]],
    operationId: "op-cache",
    preloadedDocs,
  });
  const plan2 = await planCommands({
    auth,
    commands: [buildFeedingCommands(2, 25)[1]],
    operationId: "op-cache",
    preloadedDocs,
  });

  assert.equal(db.stats.docReads, readsBefore);
  assert.equal(plan1.rows[0].valid, true);
  assert.equal(plan2.rows[0].valid, true);
  // Caller's preloadedDocs must not be mutated by planCommands writes
  assert.equal(preloadedDocs.get("feeds/feed-1").totalStock, 5000);
  assert.equal(preloadedDocs.get("ponds/pond-1").samplings.length, 0);
});
