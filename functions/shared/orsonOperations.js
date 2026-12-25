const { randomUUID } = require("node:crypto");
const { authorizeAgent, validId, fail } = require("./orsonActionAuth");
const {
  planCommands,
  hash,
  clean,
  cloneDocData,
} = require("./orsonCommandPlan");
let contract;
try {
  contract = require("../../shared/orsonAgentContract");
} catch {
  try {
    require("../../scripts/register-typescript.cjs");
    contract = require("../../shared/orsonAgentContract.ts");
  } catch {
    contract = require("./orsonAgentContract");
  }
}
const { ORSON_ACTIONS } = contract;
const MAX_ROWS = 30;
const MAX_SINGLE_TX_WRITES = 450;
const publicOperation = (op) => ({
  id: op.id,
  revision: op.revision,
  state: op.state,
  rows: op.rows.map(({ basis, ...row }) => row),
  expiresAt: op.expiresAt,
  receipts: op.receipts || [],
});
const groupCommands = (commands) => {
  const groups = new Map();
  for (const c of commands) {
    // All commands for a pond share one atomic group; source side effects stay together.
    const key = c.pondId
      ? `pond:${c.pondId}`
      : c.itemId
        ? `inventory:${c.itemType}:${c.itemId}`
        : `ledger:${c.type}:${c.recordId || c.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  return [...groups.values()];
};
const isDocRef = (ref) =>
  Boolean(
    ref &&
      typeof ref.path === "string" &&
      typeof ref.doc !== "function" &&
      typeof ref.where !== "function",
  );
const isCollectionRef = (ref) =>
  Boolean(
    ref && typeof ref.path === "string" && typeof ref.doc === "function",
  );
const wrapSnap = (ref, snap) => {
  const rawData =
    snap && typeof snap.data === "function" ? snap.data() : undefined;
  const exists =
    snap && typeof snap.exists === "boolean"
      ? snap.exists
      : rawData !== undefined;
  const cachedData =
    exists && rawData !== undefined ? cloneDocData(rawData) : undefined;
  return {
    id: snap?.id ?? ref?.id,
    exists,
    ref: snap?.ref ?? ref,
    data: () =>
      cachedData !== undefined ? cloneDocData(cachedData) : undefined,
  };
};
async function batchGetDocs(reader, refs) {
  if (!refs.length) return [];
  if (typeof reader.getAll === "function") {
    return reader.getAll(...refs);
  }
  return Promise.all(
    refs.map((ref) =>
      typeof reader.get === "function" ? reader.get(ref) : ref.get(),
    ),
  );
}
function collectRefsForCommands(base, commands, { accessOnly = false } = {}) {
  const refsByPath = new Map();
  const add = (col, id) => {
    if (!validId(id)) return;
    const ref = base.collection(col).doc(id);
    if (ref?.path && !refsByPath.has(ref.path)) {
      refsByPath.set(ref.path, ref);
    }
  };
  for (const c of Array.isArray(commands) ? commands : []) {
    if (!c || typeof c !== "object") continue;
    if (c.pondId) {
      add("ponds", c.pondId);
      if (c.type === "start_cycle") add("physicalPonds", c.pondId);
    }
    if (accessOnly) continue;
    if (Array.isArray(c.allocations)) {
      for (const a of c.allocations) {
        if (a?.inventoryFeedId) add("feeds", a.inventoryFeedId);
      }
    }
    if (c.itemId && (c.itemType === "feed" || c.itemType === "additive")) {
      add(c.itemType === "additive" ? "additives" : "feeds", c.itemId);
    }
    if (c.recordId) {
      if (c.type === "record_harvest") add("harvestRecords", c.recordId);
      else if (c.type === "record_expense") add("expenses", c.recordId);
      else if (c.type === "record_revenue") add("revenues", c.recordId);
    }
  }
  return [...refsByPath.values()];
}
function collectAccessRefs(auth, op) {
  const commands = [];
  for (const row of Array.isArray(op?.rows) ? op.rows : []) {
    if (!row?.valid) continue;
    const command = row.command;
    const action = command && ORSON_ACTIONS[command.type];
    if (!action || !auth.allowed(action.permission)) break;
    commands.push(command);
  }
  return collectRefsForCommands(auth.base, commands, { accessOnly: true });
}
async function createPreloadedTx(tx, initialRefs = []) {
  const snapCache = new Map();
  const collectionCache = new Map();
  const preload = async (refs) => {
    const unique = [];
    const seen = new Set();
    for (const ref of refs) {
      if (!isDocRef(ref)) continue;
      if (snapCache.has(ref.path) || seen.has(ref.path)) continue;
      seen.add(ref.path);
      unique.push(ref);
    }
    if (!unique.length) return;
    const snaps = await batchGetDocs(tx, unique);
    for (let i = 0; i < unique.length; i++) {
      snapCache.set(unique[i].path, wrapSnap(unique[i], snaps[i]));
    }
  };
  await preload(initialRefs);
  return {
    preload,
    hasCached: (docPath) => Boolean(docPath && snapCache.has(docPath)),
    seedCache: (docPath, ref, snap) => {
      if (docPath && !snapCache.has(docPath)) {
        snapCache.set(docPath, wrapSnap(ref, snap));
      }
    },
    toPreloadedDocs: (basePath) => {
      const docs = new Map();
      const prefix = `${basePath}/`;
      for (const [docPath, snap] of snapCache.entries()) {
        if (!docPath.startsWith(prefix)) continue;
        const rel = docPath.slice(prefix.length);
        const parts = rel.split("/");
        if (parts.length !== 2) continue;
        const id = parts[1];
        docs.set(rel, snap.exists ? { ...snap.data(), id } : null);
      }
      return docs;
    },
    async get(ref) {
      if (isDocRef(ref)) {
        if (snapCache.has(ref.path)) return snapCache.get(ref.path);
        const snap = wrapSnap(ref, await tx.get(ref));
        snapCache.set(ref.path, snap);
        return snap;
      }
      return tx.get(ref);
    },
    async getCollection(colRef) {
      if (isCollectionRef(colRef) && collectionCache.has(colRef.path)) {
        return collectionCache.get(colRef.path);
      }
      const snapshot = await tx.get(colRef);
      const entries = snapshot.docs.map((doc) => ({
        id: doc.id,
        ref: doc.ref ?? colRef.doc(doc.id),
        data: cloneDocData(doc.data()),
      }));
      if (isCollectionRef(colRef)) {
        collectionCache.set(colRef.path, entries);
      }
      return entries;
    },
    set: (...a) => tx.set(...a),
    update: (...a) => tx.update(...a),
    delete: (...a) => tx.delete(...a),
  };
}
function createOverlayTx(cachedTx, basePath, pendingWrites, preloadedCollections) {
  const prefix = `${basePath}/`;
  return {
    async get(ref) {
      if (isDocRef(ref)) {
        const pending = pendingWrites.get(ref.path);
        if (!pending) return cachedTx.get(ref);
        if (pending.delete) {
          return { id: ref.id, exists: false, ref, data: () => undefined };
        }
        if (pending.replace) {
          const val = cloneDocData(pending.values);
          return {
            id: ref.id,
            exists: true,
            ref,
            data: () => cloneDocData(val),
          };
        }
        const baseSnap = await cachedTx.get(ref);
        const baseData = baseSnap.exists ? baseSnap.data() : {};
        const merged = { ...baseData, ...cloneDocData(pending.values) };
        return {
          id: ref.id,
          exists: true,
          ref,
          data: () => cloneDocData(merged),
        };
      }
      if (isCollectionRef(ref)) {
        const collectionName = ref.path.startsWith(prefix)
          ? ref.path.slice(prefix.length)
          : null;
        let entries;
        if (collectionName && preloadedCollections?.has(collectionName)) {
          entries = preloadedCollections
            .get(collectionName)
            .map(([id, data]) => ({
              id,
              ref: ref.doc(id),
              data: cloneDocData(data),
            }));
        } else {
          entries = await cachedTx.getCollection(ref);
          if (collectionName && preloadedCollections) {
            preloadedCollections.set(
              collectionName,
              entries.map((e) => [e.id, cloneDocData({ ...e.data, id: e.id })]),
            );
          }
        }
        const byId = new Map(
          entries.map((entry) => [
            entry.id,
            { id: entry.id, ref: entry.ref, data: cloneDocData(entry.data) },
          ]),
        );
        for (const write of pendingWrites.values()) {
          if (`${basePath}/${write.collection}` !== ref.path) continue;
          if (write.delete) {
            byId.delete(write.id);
          } else if (write.replace) {
            byId.set(write.id, {
              id: write.id,
              ref: write.ref,
              data: cloneDocData(write.values),
            });
          } else {
            const prev = byId.get(write.id);
            byId.set(write.id, {
              id: write.id,
              ref: write.ref,
              data: {
                ...(prev ? prev.data : {}),
                ...cloneDocData(write.values),
              },
            });
          }
        }
        const docs = [...byId.values()].map((entry) => ({
          id: entry.id,
          exists: true,
          ref: entry.ref,
          data: () => cloneDocData(entry.data),
        }));
        return { docs, size: docs.length, empty: docs.length === 0 };
      }
      return cachedTx.get(ref);
    },
    set: (...a) => cachedTx.set(...a),
    update: (...a) => cachedTx.update(...a),
    delete: (...a) => cachedTx.delete(...a),
  };
}
function applyPlanWrites(base, pendingWrites, writes) {
  for (const write of writes) {
    const target = base.collection(write.collection).doc(write.id);
    const existing = pendingWrites.get(target.path);
    if (write.delete) {
      pendingWrites.set(target.path, {
        ref: target,
        collection: write.collection,
        id: write.id,
        delete: true,
        replace: true,
        values: {},
      });
    } else if (write.replace) {
      pendingWrites.set(target.path, {
        ref: target,
        collection: write.collection,
        id: write.id,
        delete: false,
        replace: true,
        values: clean(write.values),
      });
    } else {
      pendingWrites.set(target.path, {
        ref: target,
        collection: write.collection,
        id: write.id,
        delete: false,
        replace: Boolean(existing && !existing.delete && existing.replace),
        values: clean({
          ...(existing && !existing.delete ? existing.values : {}),
          ...write.values,
        }),
      });
    }
  }
}
const isTransactionContention = (error) =>
  error?.code === 10 ||
  error?.code === "aborted" ||
  error?.code === "ABORTED" ||
  /transaction.*(aborted|contention|conflict)|too much contention/i.test(
    String(error?.message || ""),
  );

function createOperationService(db) {
  const refFor = (companyId, id) =>
    db
      .collection("companies")
      .doc(companyId)
      .collection("orsonOperations")
      .doc(id);
  const checkOwner = (op, uid) => {
    if (!op || op.uid !== uid)
      fail("Operation unavailable.", "permission-denied");
  };
  async function checkAccess(auth, op, tx, preloadedDocs) {
    // Saved commands describe already-committed history. Rechecking them can
    // make an otherwise valid current draft inaccessible after an action is
    // removed or renamed in a later contract version.
    const rows = Array.isArray(op?.rows) ? op.rows : [];
    const candidateRefs = collectAccessRefs(auth, op);
    const missing = [];
    for (const ref of candidateRefs) {
      const prefix = `${auth.base.path}/`;
      const key =
        ref.path && ref.path.startsWith(prefix)
          ? ref.path.slice(prefix.length)
          : null;
      if (key && preloadedDocs && preloadedDocs.has(key)) continue;
      if (tx?.hasCached?.(ref.path)) continue;
      missing.push({ key, ref });
    }
    const fetchedDocs = new Map();
    if (missing.length) {
      const snaps = await batchGetDocs(
        tx || db,
        missing.map((item) => item.ref),
      );
      for (let i = 0; i < missing.length; i++) {
        const item = missing[i];
        const snap = wrapSnap(item.ref, snaps[i]);
        if (tx?.seedCache && item.ref.path) {
          tx.seedCache(item.ref.path, item.ref, snap);
        }
        const record = snap.exists ? { ...snap.data(), id: item.ref.id } : null;
        if (item.key) {
          fetchedDocs.set(item.key, record);
          if (preloadedDocs) {
            preloadedDocs.set(item.key, record ? cloneDocData(record) : null);
          }
        }
      }
    }
    const readDoc = async (collection, id) => {
      const key = `${collection}/${id}`;
      if (preloadedDocs && preloadedDocs.has(key)) {
        const cached = preloadedDocs.get(key);
        return cached ? cloneDocData(cached) : undefined;
      }
      if (fetchedDocs.has(key)) {
        const cached = fetchedDocs.get(key);
        return cached ? cloneDocData(cached) : undefined;
      }
      const ref = auth.base.collection(collection).doc(id);
      const snap = await (tx ? tx.get(ref) : ref.get());
      return snap.data();
    };
    for (const row of rows) {
      if (!row.valid) continue;
      const command = row.command;
      const action = command && ORSON_ACTIONS[command.type];
      if (!action)
        fail(
          "This draft contains an unsupported action. Prepare it again before saving.",
          "failed-precondition",
        );
      auth.require(action.permission);
      if (command.pondId) {
        let pond = await readDoc("ponds", command.pondId);
        if (!pond && command.type === "start_cycle") {
          pond = await readDoc("physicalPonds", command.pondId);
        }
        auth.checkPond(pond);
      }
    }
  }
  async function get({ uid, companyId, operationId }) {
    if (!validId(operationId)) fail("Invalid operation ID.");
    let companySnap;
    let userSnap;
    let opSnap;
    if (uid && validId(companyId) && typeof db.getAll === "function") {
      [companySnap, userSnap, opSnap] = await db.getAll(
        db.collection("companies").doc(companyId),
        db.collection("users").doc(uid),
        refFor(companyId, operationId),
      );
    }
    const auth = await authorizeAgent(
      db,
      uid,
      companyId,
      null,
      companySnap && userSnap ? { companySnap, userSnap } : {},
    );
    const op = (opSnap || (await refFor(companyId, operationId).get())).data();
    checkOwner(op, uid);
    await checkAccess(auth, op);
    return publicOperation(op);
  }
  async function prepare({
    uid,
    companyId,
    operationId = randomUUID(),
    revision,
    commands,
    discard = false,
  }) {
    if (!validId(operationId)) fail("Invalid operation ID.");
    if (
      !discard &&
      (!Array.isArray(commands) ||
        !commands.length ||
        commands.length > MAX_ROWS ||
        JSON.stringify(commands).length > 100000)
    )
      fail("Provide between 1 and 30 entries.");
    return db.runTransaction(async (tx) => {
      const ref = refFor(companyId, operationId);
      const base = validId(companyId)
        ? db.collection("companies").doc(companyId)
        : null;
      const preloadRefs =
        uid && base
          ? [
              base,
              db.collection("users").doc(uid),
              ref,
              ...(!discard ? collectRefsForCommands(base, commands) : []),
            ]
          : [];
      const cachedTx = await createPreloadedTx(tx, preloadRefs);
      const auth = await authorizeAgent(db, uid, companyId, cachedTx);
      const old = (await cachedTx.get(ref)).data();
      if (old) {
        checkOwner(old, uid);
        await checkAccess(auth, old, cachedTx);
        if (old.revision !== revision)
          fail("The draft changed. Reload it before editing.", "aborted");
        if (old.state === "completed" || old.state === "discarded")
          fail("This operation is already closed.");
      }
      if (discard) {
        if (!old) fail("Operation unavailable.");
        const op = { ...old, state: "discarded", revision: old.revision + 1 };
        tx.set(ref, op);
        return publicOperation(op);
      }
      const saved = new Set(
        (old?.receipts || [])
          .filter((r) => r.status === "saved")
          .flatMap((r) => r.rowIds),
      );
      const ids = new Set();
      for (const c of commands) {
        if (!c || !validId(c.id) || ids.has(c.id) || saved.has(c.id))
          fail("Entries must have unique, unsaved row IDs.");
        if (
          !c.values ||
          typeof c.values !== "object" ||
          Array.isArray(c.values) ||
          Object.values(c.values).some(
            (v) => !["string", "number", "boolean"].includes(typeof v),
          ) ||
          (c.allocations !== undefined &&
            (!Array.isArray(c.allocations) ||
              c.allocations.some(
                (a) =>
                  !a ||
                  typeof a.inventoryFeedId !== "string" ||
                  !["number", "string"].includes(typeof a.quantityKg),
              )))
        )
          fail("Entry fields must contain text, numbers, or booleans.");
        ids.add(c.id);
      }
      const preloadedDocs = cachedTx.toPreloadedDocs(auth.base.path);
      const preloadedCollections = new Map();
      const rows = [];
      for (const command of commands) {
        if (
          commands.length !== 1 &&
          ["void_inventory_purchase", "delete_inventory_item"].includes(
            command.type,
          )
        ) {
          rows.push({
            command: clean(command),
            title: "Review entry",
            target: "",
            valid: false,
            error:
              command.type === "void_inventory_purchase"
                ? "Void one inventory purchase per confirmed operation."
                : "Delete one inventory item per confirmed operation.",
            warnings: [],
            effects: [],
          });
          continue;
        }
        try {
          const plan = await planCommands({
            auth,
            commands: [command],
            operationId,
            transaction: cachedTx,
            preloadedDocs,
            preloadedCollections,
          });
          rows.push({ ...plan.rows[0], basis: plan.basis });
        } catch (error) {
          if (["permission-denied", "unauthenticated"].includes(error.code))
            throw error;
          rows.push({
            command: clean(command),
            title: "Review entry",
            target: "",
            valid: false,
            error: error.code
              ? error.message
              : "This entry could not be validated.",
            warnings: [],
            effects: [],
          });
        }
      }
      const op = {
        id: operationId,
        uid,
        companyId,
        revision: (old?.revision || 0) + 1,
        state: "draft",
        rows,
        receipts: (old?.receipts || []).filter((r) => r.status === "saved"),
        savedCommands: [
          ...(old?.savedCommands || []),
          ...(old?.rows || [])
            .filter((r) => saved.has(r.command.id))
            .map((r) => r.command),
        ],
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        createdAt: old?.createdAt || Date.now(),
        updatedAt: Date.now(),
      };
      tx.set(ref, op);
      return publicOperation(op);
    });
  }
  async function prevalidateInTx(
    tx,
    { uid, companyId, operationId, revision, selectedRowIds, selectionHash },
  ) {
    if (!uid || !validId(companyId)) {
      await authorizeAgent(db, uid, companyId, tx);
    }
    const ref = refFor(companyId, operationId);
    const base = db.collection("companies").doc(companyId);
    const cachedTx = await createPreloadedTx(tx, [
      base,
      db.collection("users").doc(uid),
      ref,
    ]);
    const auth = await authorizeAgent(db, uid, companyId, cachedTx);
    const op = (await cachedTx.get(ref)).data();
    checkOwner(op, uid);
    const accessRefs = collectAccessRefs(auth, op);
    const canPreloadSelected =
      !op.selectionHash &&
      op.revision === revision &&
      op.state !== "discarded" &&
      op.expiresAt >= Date.now();
    const selectedCommandsForPreload = canPreloadSelected
      ? selectedRowIds
          .map((id) => op.rows.find((r) => r.command.id === id))
          .filter((r) => r?.valid)
          .map((r) => r.command)
      : [];
    await cachedTx.preload([
      ...accessRefs,
      ...collectRefsForCommands(base, selectedCommandsForPreload),
    ]);
    const preloadedDocs = cachedTx.toPreloadedDocs(auth.base.path);
    const preloadedCollections = new Map();
    await checkAccess(auth, op, cachedTx, preloadedDocs);
    if (op.revision !== revision)
      fail("The draft changed. Review the current version.", "aborted");
    if (op.selectionHash) {
      if (op.selectionHash !== selectionHash)
        fail("This confirmation already has a different selection.");
      return { alreadyBound: true, auth, op, cachedTx, preloadedCollections };
    }
    if (op.state === "discarded" || op.expiresAt < Date.now())
      fail("This draft expired or was discarded. Prepare a new draft.");
    const selected = selectedRowIds.map((id) =>
      op.rows.find((r) => r.command.id === id),
    );
    if (selected.some((row) => !row?.valid))
      fail("Resolve the selected entries before saving.");
    const singlePlans = new Map();
    for (const reviewed of selected) {
      const current = await planCommands({
        auth,
        commands: [reviewed.command],
        operationId,
        transaction: cachedTx,
        preloadedDocs,
        preloadedCollections,
      });
      if (current.basis !== reviewed.basis)
        fail(
          "Records changed. Refresh and review the draft before saving.",
          "aborted",
        );
      singlePlans.set(reviewed.command.id, current);
    }
    const groups = [];
    const initialPlans = [];
    for (const commands of groupCommands(selected.map((r) => r.command))) {
      const plan =
        commands.length === 1
          ? singlePlans.get(commands[0].id)
          : await planCommands({
              auth,
              commands,
              operationId,
              transaction: cachedTx,
              preloadedDocs,
              preloadedCollections,
            });
      // Compare the reviewed effects/values as well as domain conflict fingerprints.
      for (const row of plan.rows) {
        const reviewed = op.rows.find((r) => r.command.id === row.command.id);
        if (
          hash([row.before, row.effects]) !==
          hash([reviewed.before, reviewed.effects])
        )
          fail(
            "Records or costs changed. Refresh and review the draft before saving.",
            "aborted",
          );
      }
      groups.push({
        id: hash(commands.map((c) => c.id)).slice(0, 32),
        commands,
        basis: plan.basis,
      });
      initialPlans.push(plan);
    }
    return {
      alreadyBound: false,
      auth,
      op,
      groups,
      initialPlans,
      cachedTx,
      preloadedCollections,
    };
  }
  async function confirm({
    uid,
    companyId,
    operationId,
    revision,
    selectedRowIds,
  }) {
    if (
      !validId(operationId) ||
      !Array.isArray(selectedRowIds) ||
      !selectedRowIds.length ||
      new Set(selectedRowIds).size !== selectedRowIds.length
    )
      fail("Select entries to save.");
    const ref = refFor(companyId, operationId);
    const selectionHash = hash([...selectedRowIds].sort());

    // Optimistic single-transaction path: preload all referenced docs in one batch,
    // prevalidate, and commit all selected groups atomically via an in-memory write
    // overlay. If any group fails or conflicts mid-batch, bind only the validated
    // selection (no domain writes) and fall back cleanly to isolated per-group txs.
    let stage = "prevalidate";
    let groupCount = 0;
    let optimistic;
    try {
      optimistic = await db.runTransaction(async (tx) => {
        stage = "prevalidate";
        groupCount = 0;
        const pre = await prevalidateInTx(tx, {
          uid,
          companyId,
          operationId,
          revision,
          selectedRowIds,
          selectionHash,
        });
        if (pre.alreadyBound) {
          const allSaved = (pre.op.groups || []).every((g) =>
            (pre.op.receipts || []).some(
              (r) => r.groupId === g.id && r.status === "saved",
            ),
          );
          if (allSaved) return { done: true, op: pre.op };
          return { fallback: true, prepared: pre.op };
        }
        const { auth, op, groups, initialPlans, cachedTx, preloadedCollections } =
          pre;
        groupCount = groups.length;
        const bindForFallback = () => {
          const next = { ...op, selectionHash, groups };
          stage = "commit";
          tx.set(ref, next);
          return { fallback: true, prepared: next };
        };
        const pendingWrites = new Map();
        const overlayTx = createOverlayTx(
          cachedTx,
          auth.base.path,
          pendingWrites,
          preloadedCollections,
        );
        let receipts = [...(op.receipts || [])];
        for (let i = 0; i < groups.length; i++) {
          const group = groups[i];
          if (
            receipts.some(
              (r) => r.groupId === group.id && r.status === "saved",
            )
          )
            continue;
          let plan;
          if (i === 0 && pendingWrites.size === 0) {
            plan = initialPlans[0];
          } else {
            try {
              plan = await planCommands({
                auth,
                commands: group.commands,
                operationId,
                transaction: overlayTx,
              });
            } catch (error) {
              if (["permission-denied", "unauthenticated"].includes(error.code))
                throw error;
              return bindForFallback();
            }
          }
          if (plan.basis !== group.basis) return bindForFallback();
          applyPlanWrites(auth.base, pendingWrites, plan.writes);
          if (pendingWrites.size + 1 > MAX_SINGLE_TX_WRITES) {
            return bindForFallback();
          }
          const receipt = {
            groupId: group.id,
            rowIds: group.commands.map((c) => c.id),
            status: "saved",
            message: `Saved ${group.commands.length} ${group.commands.length === 1 ? "entry" : "entries"}.`,
            links: plan.links,
            savedAt: Date.now(),
          };
          receipts = [
            ...receipts.filter((r) => r.groupId !== group.id),
            receipt,
          ];
        }
        stage = "commit";
        for (const write of pendingWrites.values()) {
          if (write.delete) tx.delete(write.ref);
          else tx.set(write.ref, write.values, { merge: !write.replace });
        }
        const nextOp = {
          ...op,
          selectionHash,
          groups,
          receipts,
          state: op.rows.every((row) =>
            receipts.some(
              (r) => r.status === "saved" && r.rowIds.includes(row.command.id),
            ),
          )
            ? "completed"
            : "partial",
          updatedAt: Date.now(),
        };
        tx.set(ref, nextOp);
        return { done: true, op: nextOp };
      });
    } catch (error) {
      if (
        stage === "commit" &&
        groupCount > 1 &&
        isTransactionContention(error)
      ) {
        optimistic = { fallback: true };
      } else {
        throw error;
      }
    }

    if (optimistic?.done) {
      return publicOperation(optimistic.op);
    }

    // Fallback: isolated per-group transactions (exact baseline semantics for
    // partial failures, cross-group stock/basis conflicts, or write contention).
    const prepared =
      optimistic?.prepared ||
      (await db.runTransaction(async (tx) => {
        const pre = await prevalidateInTx(tx, {
          uid,
          companyId,
          operationId,
          revision,
          selectedRowIds,
          selectionHash,
        });
        if (pre.alreadyBound) return pre.op;
        const next = { ...pre.op, selectionHash, groups: pre.groups };
        tx.set(ref, next);
        return next;
      }));

    for (const group of prepared.groups || []) {
      try {
        await db.runTransaction(async (tx) => {
          const base = db.collection("companies").doc(companyId);
          const cachedTx = await createPreloadedTx(tx, [
            base,
            db.collection("users").doc(uid),
            ref,
            ...collectRefsForCommands(base, group.commands),
          ]);
          const auth = await authorizeAgent(db, uid, companyId, cachedTx);
          const op = (await cachedTx.get(ref)).data();
          checkOwner(op, uid);
          if (op.revision !== revision || op.state === "discarded")
            fail("The draft changed.", "aborted");
          if (
            op.receipts.some(
              (r) => r.groupId === group.id && r.status === "saved",
            )
          )
            return;
          if (op.expiresAt < Date.now()) fail("The draft expired.");
          const preloadedDocs = cachedTx.toPreloadedDocs(auth.base.path);
          const plan = await planCommands({
            auth,
            commands: group.commands,
            operationId,
            transaction: cachedTx,
            preloadedDocs,
          });
          if (plan.basis !== group.basis)
            fail(
              "Records changed since review. Refresh the remaining entries.",
              "aborted",
            );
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
            ...op.receipts.filter((r) => r.groupId !== group.id),
            receipt,
          ];
          tx.update(ref, {
            receipts,
            state: op.rows.every((row) =>
              receipts.some(
                (r) =>
                  r.status === "saved" && r.rowIds.includes(row.command.id),
              ),
            )
              ? "completed"
              : "partial",
            updatedAt: Date.now(),
          });
        });
      } catch (error) {
        if (["permission-denied", "unauthenticated"].includes(error.code))
          throw error;
        // Store an unsuccessful result only after fresh authorization; no domain write occurred.
        await db.runTransaction(async (tx) => {
          const base = db.collection("companies").doc(companyId);
          const cachedTx = await createPreloadedTx(tx, [
            base,
            db.collection("users").doc(uid),
            ref,
          ]);
          await authorizeAgent(db, uid, companyId, cachedTx);
          const op = (await cachedTx.get(ref)).data();
          checkOwner(op, uid);
          if (
            op.revision !== revision ||
            op.receipts.some(
              (r) => r.groupId === group.id && r.status === "saved",
            )
          )
            return;
          tx.update(ref, {
            state: "partial",
            receipts: [
              ...op.receipts.filter((r) => r.groupId !== group.id),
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
    return get({ uid, companyId, operationId });
  }
  return { prepare, confirm, get };
}
module.exports = { createOperationService, groupCommands, publicOperation };
