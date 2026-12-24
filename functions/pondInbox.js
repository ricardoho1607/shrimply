'use strict';

const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const admin = require('./firebaseAdmin');
const { getEnterprisePondStatus, visiblePondAlerts } = require('./shared/orsonDomain/enterpriseBlocks');
const { getFarmDateKey, resolveFarmTimeZone } = require('./shared/orsonDomain/farmDate');
const { evaluateMeasurementFreshness } = require('./shared/orsonDomain/orsonEvidence');
const { normalizePondData } = require('./shared/orson/normalizePondData');
const { calculatePondMetrics } = require('./shared/orson/metrics');
const { currentWater } = require('./shared/orson/fieldWater');

const INPUTS = [
  'samplings', 'mortalityRecords', 'latestLabStatus', 'cycleStatus', 'pondCycleId', 'cycleId',
  'docStart', 'archived', 'isArchived', 'archivedAt', 'deletedAt', 'endedAt', 'cycleEndedAt',
  'status', 'initialPopulation', 'totalHarvestedPopulation', 'finalHarvestDate',
];
const changedPondInputs = (before, after) => !before || !after ||
  INPUTS.some(field => !isDeepStrictEqual(before[field], after[field]));

function eligible(company, pond) {
  return company && company.businessSize !== 'enterprise' && company.farmType !== 'buyer'
    && pond && (pond.cycleStatus ?? 'active') === 'active'
    && !['ended', 'archived', 'deleted', 'inactive'].includes(pond.status)
    && !pond.archived && !pond.isArchived && !pond.archivedAt && !pond.deletedAt
    && !pond.endedAt && !pond.cycleEndedAt && !pond.finalHarvestDate;
}

// A combined condition can replace a simple explanation in the cube. Keep the
// underlying incident identity, so e.g. turning hot doesn't make two low-DO cards.
const issueOf = code => ({
  low_do_high_temperature: 'low_do', heavy_rain_low_do: 'low_do', do_decline: 'low_do',
  field_tan_stress: 'ammonia_elevated', salinity_shock: 'salinity_change',
})[code] || code;

function currentIssues(status, now, timeZone) {
  const issues = new Map();
  for (const warning of visiblePondAlerts(status.warnings)) {
    if (!warning.observedAt || ['missing_data', 'missing_water_quality'].includes(warning.code)) continue;
    const domain = ['lab_report_risk', 'nh3_elevated'].includes(warning.code) ? 'lab'
      : warning.code === 'feed_allocation_drop' ? 'dailyFeed' : 'water';
    const age = evaluateMeasurementFreshness(warning.observedAt, now, { domain, timeZone });
    if (!age.isFresh) continue;
    const key = issueOf(warning.code);
    const existing = issues.get(key);
    const codes = existing?.codes || [];
    codes.push(warning.code);
    if (warning.code === 'low_do_high_temperature') codes.push('low_do', 'temperature_stress', 'do_decline');
    const prefer = !existing || (existing.warning.severity !== warning.severity
      ? warning.severity === 'critical'
      : ['low_do_high_temperature', 'field_tan_stress'].includes(warning.code)
        || existing.warning.code === 'do_decline');
    if (prefer) issues.set(key, { warning, codes, sourceDate: age.dateKey, domain });
  }
  return issues;
}

// Absence of a warning alone isn't recovery. Require fresh evidence for the
// affected measurement, not a different field, a deleted reading or a new day.
// The cube already decided whether the actual values are in range.
function recoveryCheck(pond, now, timeZone) {
  const metrics = calculatePondMetrics(normalizePondData(pond, { now, timeZone }));
  const water = currentWater(metrics, now);
  const day = metrics.dailyRecords14d.find(row => row.date === getFarmDateKey(now, timeZone));
  return ({ warning, sourceDate }) => {
    const fresh = (at, domain = 'water') => {
      const age = evaluateMeasurementFreshness(at, now, { domain, timeZone });
      if (!age.isFresh || age.dateKey < sourceDate) return false;
      if (typeof at === 'string' && at.includes('T') && warning.observedAt.includes('T')) {
        return Date.parse(at) >= Date.parse(warning.observedAt);
      }
      return true;
    };
    const observed = field => day?.[field] != null && fresh(day.measurementProvenance?.[field]?.measuredAt || day.date);
    const measured = value => value != null && fresh(value.at);
    const lab = metrics.evidence?.allMetrics.lab;
    const newLab = lab?.isFresh && fresh(lab.measuredAt || lab.date, 'lab');
    switch (issueOf(warning.code)) {
      case 'low_do': return water.oxygen.some(measured);
      case 'unsafe_ph': return water.ph.some(measured);
      case 'ph_swing': return water.ph.length === 2 && water.ph.every(measured) && water.ph[0].date === water.ph[1].date;
      case 'temperature_stress': return water.temps.some(measured);
      case 'salinity_change': return measured(water.salt);
      case 'low_alkalinity': return measured(water.alkalinity);
      case 'field_nh3': return measured(water.ammonia) && ['NH3', 'NH3-N'].includes(water.ammoniaBasis)
        || (warning.displayValues?.estimated && measured(water.ammonia) && water.ph.some(measured)
          && water.temps.some(measured) && measured(water.salt));
      case 'ammonia_elevated': return measured(water.ammonia) && ['TAN-N', 'TAN'].includes(water.ammoniaBasis);
      case 'nitrite_elevated': return measured(water.nitrite) && ['NO2', 'NO2-N', 'NO2 as N'].includes(water.nitriteBasis);
      case 'mortality': return observed('mortalityCount');
      case 'recovered': return observed('mortalityObservedCount') || (observed('mortalityCount') && day.mortalityCount === 0);
      case 'weak_appetite': return observed('feedingResponse');
      case 'abnormal_shrimp_behaviour': return observed('shrimpBehaviour');
      case 'high_sludge_load': return observed('sludgeLoad');
      case 'surface_scum_observed': return observed('surfaceScum');
      case 'feed_allocation_drop': return observed('actualDailyFeedKg');
      case 'plankton_transparency_instability': return observed('transparencyCm');
      case 'lab_report_risk': case 'nh3_elevated': return newLab;
      case 'low_do_high_tan': case 'high_nitrite_low_do': return newLab && water.oxygen.some(measured);
      case 'high_ph_high_tan': case 'low_alkalinity_high_ph_swing': return newLab && water.ph.some(measured);
      case 'cross_parameter_risk:Feed leftover + low DO': return observed('feedingResponse') && water.oxygen.some(measured);
      case 'cross_parameter_risk:Feed pressure + poor water quality': return observed('actualDailyFeedKg') && water.oxygen.some(measured);
      default: return false;
    }
  };
}

// One bounded document per pond. A read/dismiss receipt belongs to a single
// account and episode. A delayed receipt cannot silence a later escalation.
function nextPondInbox({ company, pond, previous, now, version }) {
  if (!eligible(company, pond)) return null;
  const cycleId = pond.pondCycleId || pond.cycleId || pond.docStart || pond.id;
  const prior = previous?.cycleId === cycleId ? previous : null;
  const timeZone = resolveFarmTimeZone(company.timeZone || company.timezone);
  const status = getEnterprisePondStatus(pond, timeZone, now);
  const issues = currentIssues(status, now, timeZone);
  const items = {};
  let canReset;
  for (const [id, old] of Object.entries(prior?.items || {})) {
    const key = issueOf(old.warning.code);
    const current = issues.get(key);
    if (!current) {
      canReset ??= recoveryCheck(pond, now, timeZone);
      // A combined warning can temporarily hide a still-abnormal constituent.
      if (status.warnings.some(warning => warning.code === old.warning.code) || !canReset(old)) {
        items[id] = { ...old, active: false };
      }
      continue;
    }
    const older = current.sourceDate < old.sourceDate ||
      (current.warning.observedAt.includes('T') && old.warning.observedAt.includes('T')
        && Date.parse(current.warning.observedAt) < Date.parse(old.warning.observedAt));
    if (older) {
      items[id] = { ...old, active: false };
    } else if (!old.wasCritical && current.warning.severity === 'critical') {
      continue;
    } else {
      items[id] = { ...old, ...current, active: true };
    }
    issues.delete(key);
  }
  for (const [key, issue] of issues) {
    const id = createHash('sha256').update(JSON.stringify([pond.id, cycleId, key, version])).digest('hex');
    items[id] = { ...issue, active: true, wasCritical: issue.warning.severity === 'critical', timestamp: now.getTime() };
  }
  if (!Object.keys(items).length) return null;
  const receipts = Object.fromEntries(Object.entries(prior?.receipts || {}).flatMap(([uid, values]) => {
    const retained = Object.entries(values).filter(([id]) => items[id]);
    return retained.length ? [[uid, Object.fromEntries(retained)]] : [];
  }));
  // Optional presentation fields from the shared TS engine can be undefined.
  return JSON.parse(JSON.stringify({ pondName: pond.pondName || pond.id, cycleId, items, receipts, timeZone }));
}

async function syncPondInbox(db, { companyId, pondId }, now = new Date()) {
  const company = db.collection('companies').doc(companyId);
  const pond = company.collection('ponds').doc(pondId);
  const inbox = company.collection('pondAlerts').doc(pondId);
  return db.runTransaction(async transaction => {
    // Never trust a retried/out-of-order event payload or a client-supplied id.
    const [farm, live, stored] = await transaction.getAll(company, pond, inbox);
    const next = nextPondInbox({
      company: farm.data(), pond: live.exists ? { ...live.data(), id: pondId } : null,
      previous: stored.data(), now, version: [live.updateTime?.seconds, live.updateTime?.nanoseconds],
    });
    if (!next) {
      if (stored.exists) transaction.delete(inbox);
    } else if (!isDeepStrictEqual(next, stored.data())) {
      transaction.set(inbox, next);
    }
  });
}

const OVERWATCH_ONLY_POND_FIELDS = new Set(['latestPlanktonOverwatch', 'updatedAt']);
const onlyOverwatchPondFieldsChanged = (before, after) => {
  if (!before || !after) return false;
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (OVERWATCH_ONLY_POND_FIELDS.has(key)) continue;
    if (!isDeepStrictEqual(before[key], after[key])) return false;
  }
  return true;
};

const handlePondInboxChange = event => {
  const before = event.data?.before?.data(), after = event.data?.after?.data();
  if (onlyOverwatchPondFieldsChanged(before, after)) return null;
  if (!changedPondInputs(before, after)) return null;
  return syncPondInbox(admin.firestore(), event.params);
};

const onPondInboxChange = onDocumentWritten({
  document: 'companies/{companyId}/ponds/{pondId}', region: 'asia-southeast1', retry: true,
}, handlePondInboxChange);

module.exports = { onPondInboxChange, handlePondInboxChange, syncPondInbox, nextPondInbox, changedPondInputs };
