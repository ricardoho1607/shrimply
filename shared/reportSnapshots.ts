import { differenceInFarmCalendarDays, normalizeFarmDateKey } from './farmDate.ts';
import { type SharedPond, toFiniteNumber, getPondCurrentDoc } from './pondCalculations.ts';

export interface ReportHarvestLine {
  pondId: string;
  pondCycleId?: string | null;
  cycleId?: string;
  harvestType?: 'partial' | 'final';
  biomass?: number | string;
  size?: number | string;
  subBiomass?: number | string;
  subSize?: number | string;
}

export interface ReportHarvest {
  date: string;
  voided?: boolean;
  cycleId?: string;
  ponds: ReportHarvestLine[];
}

interface IndexedHarvestLine {
  cycleId: string | null;
  rawDate: string;
  dateKey: string | null;
  mainBiomass: number;
  mainPopulation: number;
  subBiomass: number;
  subPopulation: number;
  missingSize: boolean;
}

interface IndexedFinalHarvest {
  harvestIndex: number;
  rawDate: string;
  dateKey: string | null;
  pondCycleId: string | null;
  cycleId: string | null;
}

export interface ReportSnapshotHarvestIndex {
  readonly timeZone: string | undefined;
  readonly linesByPondId: ReadonlyMap<string, readonly IndexedHarvestLine[]>;
  readonly finalByPondId: ReadonlyMap<string, readonly IndexedFinalHarvest[]>;
  readonly finalByPondCycleId: ReadonlyMap<string, readonly IndexedFinalHarvest[]>;
  readonly resolveDateKey: (value: unknown, targetTimeZone?: string) => string | null;
}

const DATE_KEY_CACHE_LIMIT = 8192;

export function createFarmDateKeyCache(timeZone?: string): (value: unknown) => string | null {
  const cache = new Map<string, string | null>();
  return (value: unknown): string | null => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string') {
      const cached = cache.get(value);
      if (cached !== undefined) return cached;
      const normalized = normalizeFarmDateKey(value, timeZone);
      if (cache.size < DATE_KEY_CACHE_LIMIT) cache.set(value, normalized);
      return normalized;
    }
    return normalizeFarmDateKey(value, timeZone);
  };
}

/** Pre-index harvest records once in O(H) for multi-pond or multi-date report snapshots. */
export function createReportSnapshotHarvestIndex(
  harvests: ReportHarvest[],
  timeZone?: string,
): ReportSnapshotHarvestIndex {
  const linesByPondId = new Map<string, IndexedHarvestLine[]>();
  const finalByPondId = new Map<string, IndexedFinalHarvest[]>();
  const finalByPondCycleId = new Map<string, IndexedFinalHarvest[]>();
  const cachedResolve = createFarmDateKeyCache(timeZone);

  for (let harvestIndex = 0; harvestIndex < harvests.length; harvestIndex += 1) {
    const harvest = harvests[harvestIndex];
    if (!harvest || harvest.voided) continue;
    const lines = harvest.ponds;
    if (!lines || lines.length === 0) continue;

    const rawDate = harvest.date;
    const dateKey = cachedResolve(rawDate);

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex];
      const cycleId = line.cycleId || harvest.cycleId || null;

      if (typeof line.pondId === 'string') {
        const mainKg = toFiniteNumber(line.biomass);
        const mainSize = toFiniteNumber(line.size);
        const subKg = toFiniteNumber(line.subBiomass);
        const subSize = toFiniteNumber(line.subSize);
        const missingSize = (mainKg > 0 && mainSize <= 0) || (subKg > 0 && subSize <= 0);
        const entry: IndexedHarvestLine = {
          cycleId,
          rawDate,
          dateKey,
          mainBiomass: mainKg > 0 ? mainKg : 0,
          mainPopulation: mainKg > 0 && mainSize > 0 ? mainKg * mainSize : 0,
          subBiomass: subKg > 0 ? subKg : 0,
          subPopulation: subKg > 0 && subSize > 0 ? subKg * subSize : 0,
          missingSize,
        };
        let list = linesByPondId.get(line.pondId);
        if (!list) {
          list = [];
          linesByPondId.set(line.pondId, list);
        }
        list.push(entry);
      }

      if (line.harvestType === 'final' && rawDate) {
        const finalEntry: IndexedFinalHarvest = {
          harvestIndex,
          rawDate,
          dateKey,
          pondCycleId: line.pondCycleId || null,
          cycleId,
        };
        if (typeof line.pondId === 'string') {
          let list = finalByPondId.get(line.pondId);
          if (!list) {
            list = [];
            finalByPondId.set(line.pondId, list);
          }
          list.push(finalEntry);
        }
        if (line.pondCycleId) {
          let list = finalByPondCycleId.get(line.pondCycleId);
          if (!list) {
            list = [];
            finalByPondCycleId.set(line.pondCycleId, list);
          }
          list.push(finalEntry);
        }
      }
    }
  }

  return {
    timeZone,
    linesByPondId,
    finalByPondId,
    finalByPondCycleId,
    resolveDateKey: (value: unknown, targetTimeZone?: string) => (
      targetTimeZone === timeZone ? cachedResolve(value) : normalizeFarmDateKey(value, targetTimeZone)
    ),
  };
}

export function pondExistsOnReportDate(pond: { docStart?: string | null; cycleStartedAt?: string | null; cycleEndedAt?: string | null }, date: string, timeZone?: string): boolean {
  const start = normalizeFarmDateKey(pond.cycleStartedAt || pond.docStart, timeZone);
  const end = normalizeFarmDateKey(pond.cycleEndedAt, timeZone);
  return Boolean(start && start <= date && (!end || date <= end));
}

/** Rebuild cumulative harvests from their dated source records, never today's aggregate. */
export function buildPondReportSnapshot<T extends SharedPond & { id: string; cycleId?: string | null }>(
  pond: T,
  date: string,
  harvests: ReportHarvest[],
  timeZone?: string,
  harvestIndex?: ReportSnapshotHarvestIndex,
): T {
  const sameIndexTimeZone = Boolean(harvestIndex && harvestIndex.timeZone === timeZone);
  const resolveDate = harvestIndex && sameIndexTimeZone
    ? (value: unknown) => harvestIndex.resolveDateKey(value, timeZone)
    : createFarmDateKeyCache(timeZone);

  const key = resolveDate(date);
  if (!key) throw new Error('A valid report date is required.');

  let population = 0;
  let biomass = 0;
  let allPopulation = 0;
  let allBiomass = 0;
  const finalHarvestDates: string[] = [];

  if (harvestIndex) {
    const indexedLines = harvestIndex.linesByPondId.get(pond.id);
    if (indexedLines) {
      for (let i = 0; i < indexedLines.length; i += 1) {
        const entry = indexedLines[i];
        if (entry.cycleId && pond.cycleId && entry.cycleId !== pond.cycleId) continue;
        const harvestDate = sameIndexTimeZone ? entry.dateKey : resolveDate(entry.rawDate);
        if (!harvestDate) throw new Error('A linked harvest has no valid date. Correct it before exporting historical reports.');
        if (entry.missingSize) throw new Error('A linked harvest is missing shrimp size. Historical population cannot be reconstructed.');
        if (entry.mainBiomass > 0) {
          allBiomass += entry.mainBiomass;
          allPopulation += entry.mainPopulation;
          if (harvestDate <= key) {
            biomass += entry.mainBiomass;
            population += entry.mainPopulation;
          }
        }
        if (entry.subBiomass > 0) {
          allBiomass += entry.subBiomass;
          allPopulation += entry.subPopulation;
          if (harvestDate <= key) {
            biomass += entry.subBiomass;
            population += entry.subPopulation;
          }
        }
      }
    }

    const byPondId = harvestIndex.finalByPondId.get(pond.id);
    const byPondCycleId = pond.pondCycleId ? harvestIndex.finalByPondCycleId.get(pond.pondCycleId) : undefined;
    const candidateCount = (byPondId ? byPondId.length : 0) + (byPondCycleId ? byPondCycleId.length : 0);
    if (candidateCount > 0) {
      const seenHarvestIndices = candidateCount > 1 ? new Set<number>() : null;
      const collectFinals = (entries: readonly IndexedFinalHarvest[] | undefined) => {
        if (!entries) return;
        for (let i = 0; i < entries.length; i += 1) {
          const entry = entries[i];
          if (pond.pondCycleId && entry.pondCycleId && pond.pondCycleId !== entry.pondCycleId) continue;
          if (pond.cycleId && entry.cycleId && entry.cycleId !== pond.cycleId) continue;
          if (seenHarvestIndices) {
            if (seenHarvestIndices.has(entry.harvestIndex)) continue;
            seenHarvestIndices.add(entry.harvestIndex);
          }
          const harvestDate = sameIndexTimeZone ? entry.dateKey : resolveDate(entry.rawDate);
          if (harvestDate && harvestDate <= key) finalHarvestDates.push(harvestDate);
        }
      };
      collectFinals(byPondId);
      collectFinals(byPondCycleId);
    }
  } else {
    for (let h = 0; h < harvests.length; h += 1) {
      const harvest = harvests[h];
      if (!harvest || harvest.voided) continue;
      const lines = harvest.ponds;
      if (!lines || lines.length === 0) continue;
      let matchedFinalInRecord = false;
      let harvestDate: string | null | undefined;
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const recordCycleId = line.cycleId || harvest.cycleId;
        const cycleMatches = !recordCycleId || !pond.cycleId || recordCycleId === pond.cycleId;
        if (line.pondId === pond.id && cycleMatches) {
          if (harvestDate === undefined) harvestDate = resolveDate(harvest.date);
          if (!harvestDate) throw new Error('A linked harvest has no valid date. Correct it before exporting historical reports.');
          for (const [weight, size] of [[line.biomass, line.size], [line.subBiomass, line.subSize]]) {
            const kg = toFiniteNumber(weight);
            if (kg <= 0) continue;
            const countPerKg = toFiniteNumber(size);
            if (countPerKg <= 0) throw new Error('A linked harvest is missing shrimp size. Historical population cannot be reconstructed.');
            allBiomass += kg;
            allPopulation += kg * countPerKg;
            if (harvestDate <= key) {
              biomass += kg;
              population += kg * countPerKg;
            }
          }
        }
        if (!matchedFinalInRecord && harvest.date && line.harvestType === 'final' && cycleMatches) {
          const matchesPond = line.pondId === pond.id || (Boolean(pond.pondCycleId) && line.pondCycleId === pond.pondCycleId);
          if (matchesPond && !(pond.pondCycleId && line.pondCycleId && pond.pondCycleId !== line.pondCycleId)) {
            matchedFinalInRecord = true;
            if (harvestDate === undefined) harvestDate = resolveDate(harvest.date);
            if (harvestDate && harvestDate <= key) finalHarvestDates.push(harvestDate);
          }
        }
      }
    }
  }

  if (toFiniteNumber(pond.totalHarvestedPopulation) > allPopulation + 1 || toFiniteNumber(pond.totalHarvestedBiomass) > allBiomass + 0.01) {
    throw new Error('Some harvest history is missing. Reconcile the pond harvest records before exporting a historical report.');
  }

  if (finalHarvestDates.length > 1) finalHarvestDates.sort();

  const throughDate = (record: { date?: string }) => {
    const recordKey = resolveDate(record.date);
    return Boolean(recordKey && recordKey <= key);
  };
  const laterPostHarvest = (resolveDate(pond.postHarvestBaselineDate) || '') > key;
  return {
    ...pond,
    finalHarvestDates,
    samplings: (pond.samplings || []).filter(throughDate),
    mortalityRecords: (pond.mortalityRecords || []).filter(throughDate),
    totalHarvestedPopulation: population,
    totalHarvestedBiomass: biomass,
    ...(laterPostHarvest ? { postHarvestBaselineDate: null, postHarvestRemainingBiomass: null, postHarvestRemainingPopulation: null, postHarvestReferenceSamplingId: null, postHarvestReferenceSamplingDate: null, postHarvestReferenceMbw: null } : {}),
  };
}

export function reportCalculationOptions(pond: SharedPond, date: string, timeZone?: string) {
  const currentDateKey = normalizeFarmDateKey(date, timeZone);
  if (!currentDateKey) throw new Error('A valid observation date is required.');
  const baseline = normalizeFarmDateKey(pond.baselineDate, timeZone);
  const start = normalizeFarmDateKey(pond.docStart, timeZone);
  const currentDoc = baseline && toFiniteNumber(pond.baselineDoc) > 0 && baseline <= currentDateKey
    ? toFiniteNumber(pond.baselineDoc) + differenceInFarmCalendarDays(currentDateKey, baseline)
    : start ? differenceInFarmCalendarDays(currentDateKey, start) : 0;
  return { currentDateKey, currentDoc: Math.min(Math.max(0, currentDoc), getPondCurrentDoc(pond, timeZone, currentDateKey)), now: new Date(`${currentDateKey}T12:00:00Z`) };
}
