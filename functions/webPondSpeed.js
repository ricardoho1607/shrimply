'use strict';

const { withFinalHarvestDates } = require('./shared/orsonDomain/harvestCalculations');

// A final harvest may refer to a legacy pond ID or its cycle ID. Use the
// canonical matcher on the union, not on every harvest for every pond.
function indexFinalHarvests(records) {
  const byPond = new Map(), byCycle = new Map();
  function add(index, id, record) {
    if (!id) return;
    if (!index.has(id)) index.set(id, new Set());
    index.get(id).add(record);
  }
  for (const record of records) {
    if (record.voided || !record.date) continue;
    for (const line of record.ponds || []) {
      if (line.harvestType !== 'final') continue;
      add(byPond, line.pondId, record);
      add(byCycle, line.pondCycleId, record);
    }
  }
  return pond => {
    const candidates = new Set(byPond.get(pond.id));
    for (const record of byCycle.get(pond.pondCycleId) || []) candidates.add(record);
    return withFinalHarvestDates(pond, [...candidates]);
  };
}

// Only reuse numeric trend/production results. Authorization and source reads
// still run on every request, including on a warm instance. The Firestore
// document update time is the pond's exact revision, not the user-editable
// updatedAt value or the asynchronously incremented farm-wide change counter.
// Never cache raw farm records, current readings, risk labels or permissions.
function createProductionMemo({ capacity = 256, ttlMs = 120_000 } = {}) {
  const entries = new Map();
  return ({ companyId, uid, pondId, version, timeZone, date, operationalDate, finalHarvestDates }, calculate) => {
    if (!companyId || !uid || !pondId || !Number.isInteger(version?.seconds)
      || !Number.isInteger(version?.nanoseconds)) return calculate();
    const key = JSON.stringify([companyId, uid, pondId]);
    const revision = JSON.stringify([version.seconds, version.nanoseconds, timeZone, date, operationalDate, finalHarvestDates]);
    const entry = entries.get(key), now = Date.now();
    if (entry && entry.revision === revision && now < entry.expiresAt) return entry.value;
    const value = calculate();
    entries.delete(key);
    entries.set(key, { revision, value, expiresAt: now + ttlMs });
    if (entries.size > capacity) entries.delete(entries.keys().next().value);
    return value;
  };
}

module.exports = { indexFinalHarvests, createProductionMemo };
