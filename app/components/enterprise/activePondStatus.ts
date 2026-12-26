import {
  getEnterprisePondStatus,
  type EnterprisePond,
  type EnterprisePondStatus,
} from '../../../shared/enterpriseBlocks';
import { buildActiveEnterprisePondStatusMap } from '../../../shared/enterpriseCycleStatus';
import { getFarmDateKey, getFarmOperationalDateKey, normalizeFarmDateKey } from '../../../shared/farmDate';
import { DAY_MS } from '../../../shared/pondCalculations';

// normalizePondData splits field clocks and keeps separate feed and lab clocks.
// Check every candidate, including future evidence omitted from today's warnings.
// Extra invalidations are safe. Water and operations are fresh through 24h inclusive
// (evaluateMeasurementFreshness), other domains only need activation and day changes.
function measurementWindow(pond: EnterprisePond, now: number) {
  let next = Infinity;
  let reusable = Array.isArray(pond.samplings) && Boolean(pond.docStart)
    && normalizeFarmDateKey(pond.docStart) === pond.docStart;

  function include(value: unknown) {
    if (value == null || value === '') return;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
      try {
        value = value.toDate();
      } catch {
        reusable = false;
        return;
      }
    }
    // An offset-free timestamp may change meaning when the device zone changes.
    if (typeof value === 'string' && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value)) reusable = false;
    const at = value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : NaN;
    if (!Number.isFinite(at)) {
      reusable = false;
      return;
    }
    if (at > now) next = Math.min(next, at);
    else if (at + DAY_MS >= now) next = Math.min(next, at + DAY_MS + 1);
  }

  function record(row: unknown) {
    if (!row || typeof row !== 'object') return;
    const fields = row as Record<string, unknown>;
    include(fields.date);
    include(fields.sampleDate);
    include(fields.measuredAt);
    include(fields.observedAt);
  }

  function measurement(row: unknown) {
    if (!row || typeof row !== 'object') return;
    record(row);
    if ('feedData' in row) record(row.feedData);
    if ('observedAtByField' in row && row.observedAtByField) Object.values(row.observedAtByField).forEach(include);
  }
  // Legacy records without the mobile sampling array are never reused.
  const rows = pond.samplings ?? ('records' in pond ? pond.records : null);
  if (Array.isArray(rows)) rows.forEach(measurement);
  pond.mortalityRecords?.forEach(measurement);
  const lab = pond.latestLabStatus;
  if (lab) {
    const reports = [lab, ...Object.values<typeof lab>(lab.byType ?? {})];
    for (const report of reports) {
      record(report);
      record(report?.metrics);
      record(report?.metrics?.waterQuality);
    }
  }
  return { next, reusable };
}

interface Entry {
  status: EnterprisePondStatus;
  calculatedAt: number;
  next: number;
}

// One reader per mounted account and farm. Store edits and incremental sync
// replace changed pond objects. Rehydrated snapshots miss even with identical IDs.
export function createActivePondStatusReader(resolve = getEnterprisePondStatus) {
  let cache = new WeakMap<EnterprisePond, Entry>();
  let scope: string | undefined;

  return (ponds: readonly EnterprisePond[], timeZone?: string, asOf = new Date()) => {
    // Compute from the same instant as risk analysis, even before the day hooks tick.
    const current = JSON.stringify([timeZone, getFarmDateKey(asOf, timeZone), getFarmOperationalDateKey(asOf, timeZone)]);
    if (scope !== current) {
      cache = new WeakMap();
      scope = current;
    }
    const now = asOf.getTime();
    let nextRefreshAt = Infinity;
    const statusByPond = buildActiveEnterprisePondStatusMap(ponds, pond => {
      let entry = cache.get(pond);
      if (!entry || now < entry.calculatedAt || now >= entry.next) {
        const status = resolve(pond, timeZone, asOf);
        const { next, reusable } = measurementWindow(pond, now);
        entry = { status, calculatedAt: now, next };
        if (reusable) cache.set(pond, entry);
      }
      nextRefreshAt = Math.min(nextRefreshAt, entry.next);
      return entry.status;
    });
    return { statusByPond, nextRefreshAt };
  };
}
