"use strict";
const { HttpsError } = require("firebase-functions/v2/https");
const { hasUserPermission } = require("./shared/permissions");
const { getFarmDateKey } = require("./shared/orsonDomain/farmDate");
const P = require("./consultantPolicy");
const { readConsultantSampling } = require("./consultantSampling");
const { readConsultantLabs } = require("./consultantLabs");
const { blockActions } = require("./shared/consultantReview");

// Only these fixed language names may enter the model's system instructions.
const replyLanguages = new Map([
  ["en", "English"],
  ["id", "Indonesian"],
  ["vi", "Vietnamese"],
  ["th", "Thai"],
  ["zh", "Simplified Chinese"],
]);

function createConsultantService({ db, now = Date.now, generateInsights }) {
  const grantRef = (companyId, uid) =>
    db.collection("consultantAccess").doc(P.key(companyId, uid));
  const invitationRef = (companyId, email) =>
    db.collection("consultantInvitations").doc(P.key(companyId, email));
  const fail = () => {
    throw new HttpsError(
      "permission-denied",
      "You no longer have access to this client or pond.",
    );
  };
  const read = (ref, tx) => (tx ? tx.get(ref) : ref.get());
  async function authorize(
    uid,
    companyId,
    { pondId, manage = false, permission, tx, userSnap: providedUserSnap } = {},
  ) {
    P.id(companyId);
    if (pondId) P.id(pondId);
    const [companySnap, userSnap, accessSnap] = await Promise.all([
      read(db.doc(`companies/${companyId}`), tx),
      !tx && providedUserSnap
        ? Promise.resolve(providedUserSnap)
        : read(db.doc(`users/${uid}`), tx),
      read(grantRef(companyId, uid), tx),
    ]);
    if (
      !companySnap.exists ||
      !userSnap.exists ||
      userSnap.data().founderAccessSuspended === true
    )
      fail();
    const company = { ...companySnap.data(), id: companyId };
    const user = userSnap.data();
    const owner = hasUserPermission({
      company,
      user,
      uid,
      permission: "manageTeam",
    });
    if (manage && !owner) fail();
    const grant = owner
      ? {
          status: "active",
          allPonds: true,
          pondIds: [],
          permissions: {
            viewFinance: true,
            exportReports: true,
            useOrson: true,
          },
          updatedAt: 0,
        }
      : accessSnap.data();
    if (
      !owner &&
      (grant?.status !== "active" ||
        grant.companyId !== companyId ||
        grant.consultantId !== uid)
    )
      fail();
    if (pondId && !P.allowsPond(grant, pondId)) fail();
    if (permission && grant.permissions?.[permission] !== true) fail();
    return {
      company,
      user,
      owner,
      grant,
      companyId,
      uid,
      signature: JSON.stringify(grant),
    };
  }
  async function recheck(ctx) {
    const fresh = await authorize(ctx.uid, ctx.companyId);
    if (fresh.signature !== ctx.signature) fail();
  }
  async function validateScope(companyId, value, tx) {
    const scope = P.scope(value);
    if (scope.pondIds.length) {
      const docs = await Promise.all(
        scope.pondIds.map((pondId) =>
          read(db.doc(`companies/${companyId}/ponds/${pondId}`), tx),
        ),
      );
      if (docs.some((s) => !s.exists))
        throw new HttpsError(
          "invalid-argument",
          "One of the selected ponds is no longer available.",
        );
    }
    return scope;
  }
  async function refreshPond(companyId, pondId, { verifiedEnabled = false } = {}) {
    if (!verifiedEnabled && !(await db.doc(`consultantCompanies/${companyId}`).get()).exists)
      return;
    // Read the current pond in a transaction, rather than replaying an old event.
    return db.runTransaction(async (tx) => {
      const [enabled, company, pond] = await Promise.all([
        tx.get(db.doc(`consultantCompanies/${companyId}`)),
        tx.get(db.doc(`companies/${companyId}`)),
        tx.get(db.doc(`companies/${companyId}/ponds/${pondId}`)),
      ]);
      if (!enabled.exists) return;
      const ref = db.doc(`companies/${companyId}/consultantPonds/${pondId}`);
      if (!company.exists || !pond.exists) {
        tx.delete(ref);
        return;
      }
      const summary = P.summarizePond(
        companyId,
        pondId,
        pond.data(),
        company.data().timeZone || "UTC",
        now(),
      );
      tx.set(ref, summary);
      return summary;
    });
  }
  async function enableCompany(companyId) {
    const marker = db.doc(`consultantCompanies/${companyId}`);
    const state = await marker.get();
    const existingData = state.data();
    if (existingData?.ready) return existingData;
    await marker.set({ enabled: true }, { merge: true });
    let cursor;
    // Backfill once. Existing records remain in their original collections.
    for (;;) {
      let q = db
        .collection(`companies/${companyId}/ponds`)
        .orderBy("__name__")
        .limit(100);
      if (cursor) q = q.startAfter(cursor);
      const page = await q.get();
      for (let i = 0; i < page.docs.length; i += 10)
        await Promise.all(
          page.docs.slice(i, i + 10).map((s) => refreshPond(companyId, s.id)),
        );
      if (page.size < 100) break;
      cursor = page.docs.at(-1);
    }
    await marker.set({ ready: true }, { merge: true });
    return { ...(existingData || {}), enabled: true, ready: true };
  }
  function visibleNote(ctx, note) {
    return (
      (note.pondId
        ? P.allowsPond(ctx.grant, note.pondId)
        : ctx.grant.allPonds) &&
      (note.visibility === "shared" || note.authorId === ctx.uid)
    );
  }
  async function notesFor(ctx) {
    const collection = db.collection(
      `companies/${ctx.companyId}/consultantNotes`,
    );
    const [recent, active] = await Promise.all([
      collection.orderBy("updatedAt", "desc").limit(200).get(),
      collection
        .where("status", "in", ["open", "acknowledged"])
        .limit(2001)
        .get(),
    ]);
    if (active.size > 2000)
      throw new HttpsError(
        "resource-exhausted",
        "This company has over 2,000 open follow-ups. Complete older follow-ups first.",
      );
    const docs = new Map(
      [...recent.docs, ...active.docs].map((s) => [s.id, s]),
    );
    return [...docs.values()]
      .map((s) => ({ ...s.data(), id: s.id }))
      .filter((n) => visibleNote(ctx, n))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async function clientFor(ctx) {
    const marker = await enableCompany(ctx.companyId);
    let docs;
    if (ctx.grant.allPonds) {
      const snapshot = await db
        .collection(`companies/${ctx.companyId}/consultantPonds`)
        .limit(2001)
        .get();
      if (snapshot.size > 2000)
        throw new HttpsError(
          "resource-exhausted",
          "This company has over 2,000 pond records. Ask the owner to select specific ponds.",
        );
      docs = snapshot.docs;
    } else {
      docs = await db.getAll(
        ...ctx.grant.pondIds.map((p) =>
          db.doc(`companies/${ctx.companyId}/consultantPonds/${p}`),
        ),
      );
    }
    const timeZone = ctx.company.timeZone || "UTC";
    const time = now();
    const farmDate = getFarmDateKey(new Date(time), timeZone);
    const summaries = docs.filter((s) => s.exists).map((s) => s.data());
    // Upgrade old snapshots lazily, limited to this consultant's approved ponds.
    // Recheck at the start of the farm day and when timed readings expire.
    const stale = summaries
      .map((p, i) => ({ p, i }))
      .filter(
        ({ p }) =>
          !p.alerts ||
          (p.active &&
            (p.farmDate !== farmDate || (p.nextCheck && p.nextCheck <= time))),
      );
    for (let i = 0; i < stale.length; i += 10) {
      await Promise.all(
        stale.slice(i, i + 10).map(async ({ p, i }) => {
          summaries[i] = await refreshPond(ctx.companyId, p.id, { verifiedEnabled: true });
        }),
      );
    }
    const ponds = summaries
      .filter(Boolean)
      .map((p) => ({ ...p, targets: P.targets(marker?.targets) }));
    const [notes] = await Promise.all([notesFor(ctx), recheck(ctx)]);
    return {
      companyId: ctx.companyId,
      companyName: P.text(ctx.company.companyName) || "Company",
      farmType: P.text(ctx.company.farmType, 120) || null,
      timeZone,
      permissions: P.permissions(ctx.grant.permissions),
      scope: { allPonds: ctx.grant.allPonds, pondIds: ctx.grant.pondIds },
      ponds,
      notes,
    };
  }
  async function handle(request) {
    const uid = request.auth?.uid;
    if (!uid)
      throw new HttpsError(
        "unauthenticated",
        "Sign in to use the consultant workspace.",
      );
    if (request.auth.token?.email_verified !== true)
      throw new HttpsError(
        "permission-denied",
        "Verify your email address first.",
      );
    const guardedUserSnap =
      request._guardedAccess?.uid === uid
        ? request._guardedAccess.userSnap
        : null;
    const userSnap = guardedUserSnap || (await db.doc(`users/${uid}`).get());
    const profile = userSnap.data();
    if (!profile || profile.founderAccessSuspended === true) fail();
    const email = P.text(request.auth.token.email, 254).toLowerCase();
    const data = request.data || {};
    const action = data.action;
    if (action === "list") {
      let query = db
        .collection("consultantAccess")
        .where("consultantId", "==", uid)
        .orderBy("__name__")
        .limit(13);
      if (data.cursor) query = query.startAfter(P.id(data.cursor));
      const [grants, invitations, prefs] = await Promise.all([
        query.get(),
        db
          .collection("consultantInvitations")
          .where("email", "==", email)
          .limit(100)
          .get(),
        db.doc(`consultantPreferences/${uid}`).get(),
      ]);
      const activeGrants = grants.docs
        .slice(0, 12)
        .map((doc) => doc.data())
        .filter((grant) => grant.status === "active");
      const loadedClients = await Promise.all(
        activeGrants.map(async (grant) => {
          try {
            return await clientFor(
              await authorize(uid, grant.companyId, { userSnap }),
            );
          } catch (error) {
            if (["permission-denied", "not-found"].includes(error.code)) {
              return null;
            }
            return {
              companyId: grant.companyId,
              companyName: grant.companyName,
              farmType: null,
              timeZone: "UTC",
              permissions: P.permissions(grant.permissions),
              scope: { allPonds: grant.allPonds, pondIds: grant.pondIds },
              ponds: [],
              notes: [],
              error: "Client data could not be loaded. Refresh to try again.",
            };
          }
        }),
      );
      const clients = loadedClients.filter(Boolean);
      return {
        clients,
        invitations: invitations.docs
          .map((s) => ({ ...s.data(), id: s.id }))
          .filter(
            (i) =>
              ["invited", "requested"].includes(i.status) &&
              i.expiresAt > now(),
          ),
        pins: prefs.data()?.pins || [],
        nextCursor: grants.size > 12 ? grants.docs[11].id : null,
        fetchedAt: now(),
      };
    }
    if (action === "search") {
      const search = P.text(data.search, 100).toLowerCase();
      if (search.length < 3)
        throw new HttpsError(
          "invalid-argument",
          "Enter at least three characters of the company name.",
        );
      // Public company profiles contain only the fields approved for discovery.
      const docs = await db
        .collection("publicCompanyProfiles")
        .where("isPublicProfile", "==", true)
        .orderBy("companyName")
        .startAt(P.text(data.search, 100))
        .endAt(P.text(data.search, 100) + "\uf8ff")
        .limit(20)
        .get();
      return {
        companies: docs.docs
          .filter((s) => s.data().isSearchable !== false)
          .map((s) => ({
            id: s.data().companyId || s.id,
            name: P.text(s.data().companyName),
          })),
      };
    }
    if (action === "pin") {
      const ctx = await authorize(uid, P.id(data.companyId), {
        pondId: P.id(data.pondId),
        userSnap,
      });
      const ref = db.doc(`consultantPreferences/${uid}`),
        pin = JSON.stringify([ctx.companyId, data.pondId]);
      await db.runTransaction(async (tx) => {
        await authorize(uid, ctx.companyId, { pondId: data.pondId, tx });
        const prefs = (await tx.get(ref)).data() || {};
        const pins = new Set(prefs.pins || []);
        if (data.pinned === true) pins.add(pin);
        else pins.delete(pin);
        if (pins.size > 200)
          throw new HttpsError(
            "resource-exhausted",
            "Your watchlist can hold up to 200 ponds.",
          );
        tx.set(ref, { pins: [...pins] });
      });
      return { ok: true };
    }
    if (action === "request" || action === "invite") {
      const companyId = P.id(data.companyId);
      const targetEmail =
        action === "request" ? email : P.text(data.email, 254).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail))
        throw new HttpsError(
          "invalid-argument",
          "Enter a valid email address.",
        );
      const ref = invitationRef(companyId, targetEmail);
      await db.runTransaction(async (tx) => {
        const companySnap = await tx.get(db.doc(`companies/${companyId}`));
        if (!companySnap.exists)
          throw new HttpsError("not-found", "Company not found.");
        if (action === "request") {
          const publicProfile = (
            await tx.get(db.doc(`publicCompanyProfiles/${companyId}`))
          ).data();
          if (
            publicProfile?.isPublicProfile !== true ||
            publicProfile.isSearchable === false
          )
            fail();
        }
        if (action === "invite")
          await authorize(uid, companyId, { manage: true, tx });
        const selectedScope =
          action === "invite"
            ? await validateScope(companyId, data.scope, tx)
            : { allPonds: true, pondIds: [] };
        const existing = (await tx.get(ref)).data();
        if (existing?.status === "invited" && existing.expiresAt > now())
          throw new HttpsError(
            "already-exists",
            "An invitation is already waiting for this email.",
          );
        tx.set(ref, {
          companyId,
          companyName: P.text(companySnap.data().companyName),
          email: targetEmail,
          requestedBy: action === "request" ? uid : null,
          createdBy: uid,
          ...selectedScope,
          permissions: P.permissions(
            action === "invite" ? data.permissions : {},
          ),
          status: action === "invite" ? "invited" : "requested",
          createdAt: now(),
          expiresAt: now() + 7 * 86400000,
        });
      });
      return { ok: true };
    }
    if (["accept", "approve", "decline"].includes(action)) {
      const ref = db
        .collection("consultantInvitations")
        .doc(P.id(data.invitationId));
      let acceptedCompany;
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref),
          invitation = snap.data();
        if (
          !invitation ||
          !["invited", "requested"].includes(invitation.status) ||
          invitation.expiresAt <= now()
        )
          throw new HttpsError(
            "failed-precondition",
            "This invitation or request has expired or was already handled.",
          );
        const own = invitation.email === email;
        let targetUid = uid;
        if (action === "approve" || (action === "decline" && !own))
          await authorize(uid, invitation.companyId, { manage: true, tx });
        if (action === "accept" && (!own || invitation.status !== "invited"))
          fail();
        if (action === "accept")
          await authorize(invitation.createdBy, invitation.companyId, {
            manage: true,
            tx,
          });
        if (action === "approve") {
          if (invitation.status !== "requested" || !invitation.requestedBy)
            fail();
          targetUid = invitation.requestedBy;
        }
        if (action === "decline") {
          tx.update(ref, { status: "declined", updatedAt: now() });
          return;
        }
        const target = (await tx.get(db.doc(`users/${targetUid}`))).data();
        if (!target || target.founderAccessSuspended === true) fail();
        const company = await tx.get(
          db.doc(`companies/${invitation.companyId}`),
        );
        if (!company.exists) fail();
        const selectedScope = await validateScope(
          invitation.companyId,
          action === "approve" ? data.scope : invitation,
          tx,
        );
        const access = grantRef(invitation.companyId, targetUid);
        const previous = (await tx.get(access)).data();
        // Invitations do not silently replace an existing owner's grant configuration.
        if (previous?.status === "active")
          throw new HttpsError(
            "already-exists",
            "This consultant already has access. The owner can edit it in Access.",
          );
        tx.set(access, {
          companyId: invitation.companyId,
          companyName: P.text(company.data().companyName),
          consultantId: targetUid,
          consultantName: P.text(target.name) || "Consultant",
          status: "active",
          ...selectedScope,
          permissions: P.permissions(
            action === "approve" ? data.permissions : invitation.permissions,
          ),
          approvedBy: action === "approve" ? uid : invitation.createdBy,
          updatedAt: now(),
        });
        tx.update(ref, { status: "accepted", updatedAt: now() });
        acceptedCompany = invitation.companyId;
      });
      if (acceptedCompany) await enableCompany(acceptedCompany);
      return { ok: true };
    }
    const companyId = P.id(data.companyId);
    if (action === "manage") {
      const ctx = await authorize(uid, companyId, { manage: true, userSnap });
      const [grants, invitations, ponds, marker, notes] = await Promise.all([
        db
          .collection("consultantAccess")
          .where("companyId", "==", companyId)
          .limit(200)
          .get(),
        db
          .collection("consultantInvitations")
          .where("companyId", "==", companyId)
          .limit(200)
          .get(),
        db
          .collection(`companies/${companyId}/ponds`)
          .select("pondName")
          .limit(2000)
          .get(),
        db.doc(`consultantCompanies/${companyId}`).get(),
        notesFor(ctx),
      ]);
      await recheck(ctx);
      return {
        companyId,
        companyName: P.text(ctx.company.companyName),
        grants: grants.docs.map((s) => ({ ...s.data(), id: s.id })),
        invitations: invitations.docs
          .map((s) => ({ ...s.data(), id: s.id }))
          .filter(
            (i) =>
              ["invited", "requested"].includes(i.status) &&
              i.expiresAt > now(),
          ),
        ponds: ponds.docs.map((s) => ({
          id: s.id,
          name: P.text(s.data().pondName) || s.id,
        })),
        targets: P.targets(marker.data()?.targets),
        notes,
      };
    }
    if (["updateAccess", "revoke", "targets"].includes(action)) {
      await db.runTransaction(async (tx) => {
        await authorize(uid, companyId, { manage: true, tx });
        if (action === "targets") {
          tx.set(
            db.doc(`consultantCompanies/${companyId}`),
            { targets: P.targets(data.targets) },
            { merge: true },
          );
          return;
        }
        const ref = grantRef(companyId, P.id(data.consultantId));
        const existing = await tx.get(ref);
        if (!existing.exists)
          throw new HttpsError("not-found", "Consultant access not found.");
        const changes =
          action === "revoke"
            ? { status: "revoked" }
            : {
                ...(await validateScope(companyId, data.scope, tx)),
                permissions: P.permissions(data.permissions),
              };
        tx.update(ref, { ...changes, updatedAt: now(), approvedBy: uid });
      });
      return { ok: true };
    }
    if (action === "note") {
      const noteId = data.noteId
        ? P.id(data.noteId)
        : db.collection("_ids").doc().id;
      const ref = db.doc(`companies/${companyId}/consultantNotes/${noteId}`);
      await db.runTransaction(async (tx) => {
        const ctx = await authorize(uid, companyId, { tx });
        const existing = (await tx.get(ref)).data();
        if (
          existing &&
          (!visibleNote(ctx, existing) || data.version !== existing.version)
        )
          throw new HttpsError(
            "failed-precondition",
            "This advice changed or is no longer available. Refresh before editing.",
          );
        const pondId = existing
          ? existing.pondId
          : data.pondId
            ? P.id(data.pondId)
            : null;
        if (pondId ? !P.allowsPond(ctx.grant, pondId) : !ctx.grant.allPonds)
          fail();
        const pond = pondId
          ? await tx.get(db.doc(`companies/${companyId}/ponds/${pondId}`))
          : null;
        if (pondId && !pond?.exists)
          throw new HttpsError("not-found", "Pond not found.");
        const canEditText = !existing || existing.authorId === uid;
        const visibility =
          existing?.visibility === "shared"
            ? "shared"
            : data.visibility === "shared"
              ? "shared"
              : "draft";
        const observation = canEditText
          ? P.text(data.observation, 2000)
          : existing.observation;
        const recommendation = canEditText
          ? P.text(data.recommendation, 4000)
          : existing.recommendation;
        if (!observation || !recommendation)
          throw new HttpsError(
            "invalid-argument",
            "Add an observation and a recommendation.",
          );
        const followUpDate = canEditText
          ? data.followUpDate || null
          : existing.followUpDate;
        if (followUpDate && !P.validDate(followUpDate))
          throw new HttpsError(
            "invalid-argument",
            "Use a valid follow-up date (YYYY-MM-DD).",
          );
        const status = ["open", "acknowledged", "completed"].includes(
          data.status,
        )
          ? data.status
          : "open";
        const outcome = P.text(data.outcome, 2000);
        if (status === "completed" && !outcome)
          throw new HttpsError(
            "invalid-argument",
            "Describe the outcome before completing a follow-up.",
          );
        if (existing && !canEditText && !ctx.owner) fail();
        tx.set(ref, {
          companyId,
          companyName: P.text(ctx.company.companyName),
          pondId,
          pondName: pond ? P.text(pond.data().pondName) : null,
          authorId: existing?.authorId || uid,
          authorName:
            existing?.authorName || P.text(ctx.user.name) || "Consultant",
          observation,
          recommendation,
          followUpDate,
          visibility,
          status,
          outcome,
          createdAt: existing?.createdAt || now(),
          updatedAt: now(),
          version: (existing?.version || 0) + 1,
        });
      });
      return { ok: true, noteId };
    }
    if (action === "samplingReport" || action === "samplingDates") {
      const ctx = await authorize(uid, companyId, {
        permission: "exportReports",
        userSnap,
      });
      const result = await readConsultantSampling(db, ctx, data, now());
      await recheck(ctx);
      return result;
    }
    if (action === "labResults") {
      const pondId = P.id(data.pondId);
      const ctx = await authorize(uid, companyId, { pondId, userSnap });
      const page = await readConsultantLabs(
        db,
        ctx,
        pondId,
        data.cursor,
        now(),
      );
      await recheck(ctx);
      return page;
    }
    if (action === "insights" && data.blockKey !== undefined) {
      const ctx = await authorize(uid, companyId, {
        permission: "useOrson",
        userSnap,
      });
      const blockKey = data.blockKey;
      if (
        typeof blockKey !== "string" ||
        !/^(id|name):.{1,200}$/u.test(blockKey) ||
        data.pondId !== undefined
      )
        throw new HttpsError(
          "invalid-argument",
          "Choose one block for the recap.",
        );
      const field = blockKey.startsWith("id:") ? "blockId" : "blockName";
      const value = blockKey.slice(blockKey.indexOf(":") + 1);
      const marker = await db.doc("consultantCompanies/" + companyId).get();
      const reviewTargets = P.targets(marker.data()?.targets);
      const time = now();
      const ponds = [];
      // Read current membership rather than trusting a cached summary or client list.
      const query = db
        .collection(`companies/${companyId}/ponds`)
        .where(field, "==", value)
        .limit(2001);
      let scanned = 0;
      for await (const snap of query.stream()) {
        if (++scanned > 2000)
          throw new HttpsError(
            "resource-exhausted",
            "Too many pond records in this block.",
          );
        if (!P.allowsPond(ctx.grant, snap.id)) continue;
        const pond = P.summarizePond(
          companyId,
          snap.id,
          snap.data(),
          ctx.company.timeZone || "UTC",
          time,
          { includeLabGuidance: true },
        );
        if (pond.active && pond.blockKey === blockKey) ponds.push(pond);
      }
      if (!ponds.length)
        throw new HttpsError(
          "not-found",
          "No approved active ponds in this block.",
        );
      await recheck(ctx);
      const answer = await generateInsights({
        replyLanguage: replyLanguages.get(data.language),
        uid,
        companyId,
        company: ctx.company,
        evidence: P.blockEvidence(ponds, reviewTargets),
        question:
          "Recap only this block's approved active ponds in up to three short lines. Name the most urgent ponds, including lab warnings, with values and dates when available. Separate performance concerns and record gaps from active warnings. The interface lists next actions separately, so summarize findings only. Mention omitted flagged ponds if any. If there are no flags, say so without implying safety. Never invent targets, measurements or other ponds.",
      });
      await recheck(ctx);
      return { answer, actions: blockActions(ponds, reviewTargets) };
    }
    if (["detail", "export", "insights"].includes(action)) {
      const pondId = P.id(data.pondId);
      const ctx = await authorize(uid, companyId, {
        pondId,
        userSnap,
        permission:
          action === "export"
            ? "exportReports"
            : action === "insights"
              ? "useOrson"
              : undefined,
      });
      const [pondSnap, markerSnap] = await Promise.all([
        db.doc(`companies/${companyId}/ponds/${pondId}`).get(),
        db.doc(`consultantCompanies/${companyId}`).get(),
      ]);
      if (!pondSnap.exists)
        throw new HttpsError("not-found", "Pond not found.");
      const marker = markerSnap.data();
      const pond = {
        ...P.summarizePond(
          companyId,
          pondId,
          pondSnap.data(),
          ctx.company.timeZone || "UTC",
          now(),
          { includeLabGuidance: action === "detail" },
        ),
        targets: P.targets(marker?.targets),
      };
      const records = P.buildHistory(
        pondSnap.data(),
        ctx.company.timeZone || "UTC",
        pond.farmDate,
      );
      const offset =
        Number.isSafeInteger(data.offset) && data.offset >= 0 ? data.offset : 0;
      const history = records.slice(offset, offset + 90);
      const notes = (await notesFor(ctx)).filter((n) => n.pondId === pondId);
      const result = {
        pond,
        history,
        notes,
        nextOffset: offset + 90 < records.length ? offset + 90 : null,
      };
      if (ctx.grant.permissions.viewFinance === true && action === "detail") {
        const entries = [];
        let truncated = false;
        for (const kind of ["expenses", "revenues"]) {
          const docs = await db
            .collection(`companies/${companyId}/${kind}`)
            .where("pondId", "==", pondId)
            .limit(101)
            .get();
          truncated ||= docs.size > 100;
          for (const doc of docs.docs.slice(0, 100)) {
            const value = doc.data();
            if (
              value.status === "voided" ||
              value.voided === true ||
              P.number(value.amount) === null
            )
              continue;
            entries.push({
              date: P.text(value.date, 10),
              description: P.text(value.description),
              amount: P.number(value.amount),
              kind,
            });
          }
        }
        result.finance = {
          entries,
          currency:
            P.text(ctx.company.currencyCode || ctx.company.currency) || null,
          truncated,
        };
      }
      await recheck(ctx);
      if (action === "insights") {
        const question = P.text(data.question, 2000);
        if (!question)
          throw new HttpsError(
            "invalid-argument",
            "Enter a question about this pond.",
          );
        if (!generateInsights)
          throw new HttpsError("unavailable", "Orson is not configured.");
        const answer = await generateInsights({
          replyLanguage: replyLanguages.get(data.language),
          uid,
          companyId,
          company: ctx.company,
          question,
          evidence: { pond, history: history.slice(0, 30) },
          owner: ctx.owner,
        });
        await recheck(ctx);
        return { answer };
      }
      return result;
    }
    throw new HttpsError("invalid-argument", "Unknown consultant action.");
  }
  return { handle, refreshPond, authorize };
}
module.exports = { createConsultantService };
