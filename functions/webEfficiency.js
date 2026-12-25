'use strict';

const { isDeepStrictEqual } = require('node:util');
const { onCall } = require('./shared/guardedCallable');
const { HttpsError } = require('firebase-functions/v2/https');
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const admin = require('./firebaseAdmin');
const { assertCompanyMemberForCallable } = require('./shared/companyAccess');
const { createFinanceIndex, summarizeEntries, selectEntries, keyFor } = require('./webFinanceIndex');
const { indexFinalHarvests, createProductionMemo } = require('./webPondSpeed');
const productionMemo = createProductionMemo();
const { calculatePondMetricsWithHarvest } = require('./shared/orsonDomain/pondCalculations');
const { calculateWebPondMetrics } = require('./shared/orsonDomain/webPondOverview');
const { getEnterprisePondStatus } = require('./shared/orsonDomain/enterpriseBlocks');
const { getFarmDateKey, getFarmOperationalDateKey } = require('./shared/orsonDomain/farmDate');

const POND_FIELDS = ['pondName', 'pondArea', 'area', 'density', 'initialPopulation', 'initialStock', 'initialWeight', 'docStart',
  'stockingDate', 'supplier', 'physicalPondId', 'previousCyclePondId', 'blockId', 'blockName', 'cycleId', 'cycleName',
  'pondCycleId', 'cycleStatus', 'cycleStartedAt', 'cycleStartMode', 'endedAt', 'finalHarvestDate', 'finalHarvestDates',
  'baselineDate', 'baselineDoc', 'baselineEstimatedPopulation', 'baselineSurvivalRate', 'baselineCumulativeFeed',
  'totalHarvestedPopulation', 'totalHarvestedBiomass', 'createdAt', 'updatedAt'];
const clean = value => JSON.parse(JSON.stringify(value));
const asRows = snapshot => snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
const choices = pond => ({ ...Object.fromEntries(POND_FIELDS.filter(field => pond[field] !== undefined).map(field => [field, pond[field]])), id: pond.id });
const db = () => admin.firestore();
const index = () => createFinanceIndex(db(), admin.firestore.FieldValue);
// Initialize every targeted revision on the first event so missing fields do not
// continue to fall back to the broad legacy revision indefinitely.
function revisionChanges(source, before, after) {
  const pond = source === 'pond' || source === 'harvest';
  const pondChoices = source === 'harvest' || (source === 'pond' &&
    (!before || !after || POND_FIELDS.some(field => field !== 'updatedAt' && !isDeepStrictEqual(before[field], after[field]))));
  return { webDataRevision: 1, webPondRevision: Number(pond),
    webFinanceRevision: Number(source === 'finance'), webPondChoicesRevision: Number(pondChoices) };
}
const notify = async (companyId, source, before, after) => {
  const deltas = revisionChanges(source, before, after);
  const increments = Object.fromEntries(
    Object.entries(deltas)
      .map(([field, amount]) => [field, admin.firestore.FieldValue.increment(amount)]),
  );
  const revisionsRef = db().doc(`companies/${companyId}/meta/revisions`);
  try {
    await revisionsRef.update(increments);
  } catch (error) {
    if (error.code !== 5 && error.code !== 'not-found') throw error;
    const companySnap = await db().doc(`companies/${companyId}`).get();
    if (!companySnap.exists) return null;
    await revisionsRef.set(increments, { merge: true });
  }
  const latest = await revisionsRef.get();
  return latest.exists ? latest.data() : null;
};

const POND_OVERVIEW_VERSION = 1;
const POND_OVERVIEW_MAX_AGE_MS = 15 * 60 * 1000;
const POND_OVERVIEW_MAX_BYTES = 700_000;
const pondOverviewRef = companyId => db().doc(`companies/${companyId}/webReadModels/pondOverview`);

async function readPondOverview(companyId, timeZone, uid, { requestedRevision, now = new Date() } = {}) {
  const date = getFarmDateKey(now, timeZone);
  const operationalDate = getFarmOperationalDateKey(now, timeZone);
  const ref = pondOverviewRef(companyId);
  const hasRevision = Number.isInteger(requestedRevision) && requestedRevision > 0;
  if (hasRevision) {
    const cached = await ref.get();
    const data = cached.exists ? cached.data() : null;
    if (
      data
      && data.version === POND_OVERVIEW_VERSION
      && data.ready === true
      && data.revision === requestedRevision
      && data.timeZone === (timeZone || 'UTC')
      && data.date === date
      && data.operationalDate === operationalDate
      && Number.isFinite(data.computedAtMs)
      && now.getTime() - data.computedAtMs < POND_OVERVIEW_MAX_AGE_MS
      && Array.isArray(data.order)
      && data.ponds
      && typeof data.ponds === 'object'
    ) {
      return data.order.map(id => data.ponds[id]).filter(Boolean);
    }
  }
  const [ponds, revisionsSnap] = await Promise.all([
    loadPonds(companyId, true, timeZone, uid, now),
    hasRevision ? Promise.resolve(null) : db().doc(`companies/${companyId}/meta/revisions`).get(),
  ]);
  const liveRevision = hasRevision
    ? requestedRevision
    : (revisionsSnap?.exists ? Number(revisionsSnap.data()?.webPondRevision) || 0 : 0);
  if (liveRevision > 0) {
    const byId = Object.fromEntries(ponds.map(pond => [pond.id, pond]));
    const order = ponds.map(pond => pond.id);
    const payload = clean({
      version: POND_OVERVIEW_VERSION,
      ready: true,
      revision: liveRevision,
      timeZone: timeZone || 'UTC',
      date,
      operationalDate,
      computedAtMs: now.getTime(),
      order,
      ponds: byId,
    });
    const bytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');
    if (bytes < POND_OVERVIEW_MAX_BYTES) {
      await ref.set(payload).catch(error => {
        console.warn('[webEfficiency] Failed to persist pondOverview read model:', error?.message || error);
      });
    } else {
      await ref.set({ version: POND_OVERVIEW_VERSION, ready: false, computedAtMs: now.getTime() }).catch(() => {});
    }
  }
  return ponds;
}

async function syncPondOverviewEntry(companyId, pondId, afterPond, nextRevision, now = new Date()) {
  const ref = pondOverviewRef(companyId);
  await db().runTransaction(async transaction => {
    const snap = await transaction.get(ref);
    if (!snap.exists) return;
    const data = snap.data();
    if (!data?.ready || data.version !== POND_OVERVIEW_VERSION) return;
    const timeZone = data.timeZone || 'UTC';
    const date = getFarmDateKey(now, timeZone);
    const operationalDate = getFarmOperationalDateKey(now, timeZone);
    if (data.date !== date || data.operationalDate !== operationalDate) {
      transaction.update(ref, { ready: false });
      return;
    }
    const nextPonds = { ...(data.ponds || {}) };
    const nextOrder = Array.isArray(data.order) ? [...data.order] : Object.keys(nextPonds);
    if (!afterPond) {
      delete nextPonds[pondId];
      const idx = nextOrder.indexOf(pondId);
      if (idx >= 0) nextOrder.splice(idx, 1);
    } else {
      const priorEntry = nextPonds[pondId];
      const hydrated = {
        ...afterPond,
        id: pondId,
        ...(Array.isArray(priorEntry?.finalHarvestDates) ? { finalHarvestDates: priorEntry.finalHarvestDates } : {}),
      };
      nextPonds[pondId] = clean(buildOverview(hydrated, timeZone, now, { companyId, pondId, version: now.getTime() }));
      if (!nextOrder.includes(pondId)) nextOrder.push(pondId);
    }
    const payload = {
      version: POND_OVERVIEW_VERSION,
      ready: true,
      revision: Number.isInteger(nextRevision) ? nextRevision : (Number(data.revision) || 0) + 1,
      timeZone,
      date,
      operationalDate,
      computedAtMs: now.getTime(),
      order: nextOrder,
      ponds: nextPonds,
    };
    if (Buffer.byteLength(JSON.stringify(payload), 'utf8') >= POND_OVERVIEW_MAX_BYTES) {
      transaction.update(ref, { ready: false });
    } else {
      transaction.set(ref, payload);
    }
  });
}

async function invalidatePondOverview(companyId) {
  const ref = pondOverviewRef(companyId);
  await ref.update({ ready: false }).catch(error => {
    if (error.code !== 5 && error.code !== 'not-found') throw error;
  });
}

async function loadPonds(companyId, overview = false, timeZone, uid, now = new Date()) {
  const source = db().collection(`companies/${companyId}/ponds`).orderBy('createdAt', overview ? 'asc' : 'desc');
  const [ponds, harvests] = await Promise.all([
    (overview ? source : source.select(...POND_FIELDS)).get(),
    db().collection(`companies/${companyId}/harvestRecords`).select('date', 'voided', 'cycleId', 'ponds').get(),
  ]);
  const attachHarvestDates = indexFinalHarvests(asRows(harvests));
  return ponds.docs.map(doc => {
    const pond = attachHarvestDates({ ...doc.data(), id: doc.id });
    return overview ? buildOverview(pond, timeZone, now, { companyId, uid, version: doc.updateTime }) : choices(pond);
  });
}

function productionMetrics(pond, timeZone, operationalDate) {
  const sorted = [...(pond.samplings || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const previousSamplings = sorted.slice(0, -1);
  const previousTime = Date.parse(previousSamplings.at(-1)?.date);
  const prior = sorted.length >= 2 ? calculatePondMetricsWithHarvest({ ...pond, samplings: previousSamplings,
    mortalityRecords: (pond.mortalityRecords || []).filter(record => Date.parse(record.date || '') <= previousTime),
  }, timeZone, { currentDateKey: operationalDate }) : {
    currentBiomass: (pond.initialPopulation * (pond.initialWeight || 0.5)) / 1000,
    adjustedSR: 100, currentPopulation: pond.initialPopulation,
  };
  return {
    metrics: calculateWebPondMetrics(pond, timeZone, operationalDate),
    previous: { currentBiomass: prior.currentBiomass, adjustedSR: prior.adjustedSR, currentPopulation: prior.currentPopulation },
  };
}

function buildOverview(pond, timeZone, now = new Date(), source) {
  const date = getFarmDateKey(now, timeZone);
  const operationalDate = getFarmOperationalDateKey(now, timeZone);
  const production = productionMemo({ ...source, pondId: pond.id, timeZone, date, operationalDate,
    finalHarvestDates: pond.finalHarvestDates }, () => productionMetrics(pond, timeZone, operationalDate));
  return { ...choices(pond),
    // Daily completion badges still use today's records, not the full history.
    samplings: (pond.samplings || []).filter(record => record.date === date),
    // Re-evaluate health even when production metrics match: water evidence ages.
    webOverview: { ...production,
      enterpriseStatus: getEnterprisePondStatus(pond, timeZone, now), date, operationalDate },
  };
}

const OVERWATCH_ONLY_POND_FIELDS = new Set(['latestPlanktonOverwatch', 'updatedAt']);
function onlyOverwatchPondFieldsChanged(before, after) {
  if (!before || !after) return false;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (OVERWATCH_ONLY_POND_FIELDS.has(key)) continue;
    if (!isDeepStrictEqual(before[key], after[key])) return false;
  }
  return true;
}

async function pondOverview(request) {
  const companyId = request.data?.companyId;
  const requestedRevision = Number.isInteger(request.data?.revision) ? request.data.revision : undefined;
  const userSnap = request.auth?.uid && request._guardedAccess?.uid === request.auth.uid ? request._guardedAccess.userSnap : undefined;
  const company = await assertCompanyMemberForCallable(db(), request.auth?.uid, companyId, 'viewFarm', { userSnap });
  return clean({ ponds: await readPondOverview(companyId, company.timeZone, request.auth.uid, { requestedRevision }) });
}
exports.getWebPondOverview = onCall({ region: 'us-central1', timeoutSeconds: 120, memory: '512MiB' }, pondOverview);
exports.getWebPondOverviewSingapore = onCall({ region: 'asia-southeast1', timeoutSeconds: 120, memory: '512MiB' }, pondOverview);

async function financeView(request) {
  const companyId = request.data?.companyId;
  const userSnap = request.auth?.uid && request._guardedAccess?.uid === request.auth.uid ? request._guardedAccess.userSnap : undefined;
  await assertCompanyMemberForCallable(db(), request.auth?.uid, companyId, 'viewFinance', { userSnap });
  const data = request.data || {}, scope = typeof data.scope === 'string' ? data.scope : 'all';
  if (scope.length > 160 || scope.includes('/')) throw new HttpsError('invalid-argument', 'Invalid cycle.');
  const type = data.type === 'income' ? 'income' : 'expense';
  const search = typeof data.search === 'string' ? data.search.trim().toLowerCase() : '';
  if (search.length > 500) throw new HttpsError('invalid-argument', 'Search is too long.');
  const store = index();
  // Read current source after an edit/payment/delete before returning refreshed totals.
  if (data.changed) {
    const { id, type } = data.changed;
    if (typeof id !== 'string' || id.includes('/') || !id || id.length > 1500 || !['expense', 'income'].includes(type))
      throw new HttpsError('invalid-argument', 'Invalid changed transaction.');
    await store.sync(companyId, type, id);
  }
  const [{ entries }, ponds] = await Promise.all([
    store.read(companyId),
    data.includePonds ? loadPonds(companyId) : Promise.resolve(undefined),
  ]);
  const page = data.type === 'overview' ? { selected: [], nextCursor: null }
    : selectEntries(entries, { scope, type, search, cursor: typeof data.cursor === 'string' ? data.cursor : null });
  const recent = selectEntries(entries, { scope, pageSize: 5 }).selected;
  const selected = [...new Map([...page.selected, ...recent].map(entry => [keyFor(entry.type, entry.id), entry])).values()];
  const documents = selected.length ? await db().getAll(...selected.map(entry => store.sourceRef(companyId, entry.type, entry.id))) : [];
  const records = documents.flatMap((document, position) => document.exists && !document.data().voided
    ? [{ ...document.data(), id: document.id, type: selected[position].type }] : []);
  return clean({ summary: summarizeEntries(entries, scope), records,
    pageIds: page.selected.map(entry => keyFor(entry.type, entry.id)), recentIds: recent.map(entry => keyFor(entry.type, entry.id)),
    nextCursor: page.nextCursor, resetRequired: page.resetRequired || false,
    ...(data.includePonds ? { ponds } : {}),
  });
}
exports.getWebFinanceView = onCall({ region: 'us-central1', timeoutSeconds: 540, memory: '512MiB' }, financeView);
exports.getWebFinanceViewSingapore = onCall({ region: 'asia-southeast1', timeoutSeconds: 540, memory: '512MiB' }, financeView);

for (const [collection, type] of [['expenses', 'expense'], ['revenues', 'income']]) {
  exports[`onWeb${collection === 'expenses' ? 'Expense' : 'Revenue'}Change`] = onDocumentWritten(
    { document: `companies/{companyId}/${collection}/{recordId}`, region: 'asia-southeast1', retry: true }, async event => {
      await index().sync(event.params.companyId, type, event.params.recordId);
      await notify(event.params.companyId, 'finance');
    });
}
async function handleWebPondChange(event) {
  const before = event.data?.before?.data(), after = event.data?.after?.data();
  if (onlyOverwatchPondFieldsChanged(before, after)) return;
  const { companyId, pondId } = event.params;
  if (before?.cycleId !== after?.cycleId || before?.pondCycleId !== after?.pondCycleId) await index().invalidate(companyId);
  const revisions = await notify(companyId, 'pond', before, after);
  const nextPondRevision = revisions?.webPondRevision;
  if (pondId) await syncPondOverviewEntry(companyId, pondId, after || null, nextPondRevision);
  else await invalidatePondOverview(companyId);
}
exports.handleWebPondChange = handleWebPondChange;
exports.onWebPondChange = onDocumentWritten({ document: 'companies/{companyId}/ponds/{pondId}', region: 'asia-southeast1', retry: true }, handleWebPondChange);
exports.onWebHarvestChange = onDocumentWritten({ document: 'companies/{companyId}/harvestRecords/{recordId}', region: 'asia-southeast1', retry: true }, async event => {
  await invalidatePondOverview(event.params.companyId);
  await notify(event.params.companyId, 'harvest');
});

if (process.env.NODE_ENV === 'test') exports.__test = { financeView, loadPonds, readPondOverview, syncPondOverviewEntry, invalidatePondOverview, choices, buildOverview, revisionChanges };
