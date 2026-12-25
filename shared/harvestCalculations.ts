import {
  calculatePondMetricsWithHarvest,
  getSamplingMbw,
  isBaselineSampling,
  toFiniteNumber,
  type SharedSampling,
  type SharedPond,
} from './pondCalculations';

export type HarvestType = 'partial' | 'final';
export type HarvestDayFeedStatus = 'not_recorded' | 'fasted';

export interface HarvestDateSamplingInput {
  id: string;
  date: string;
  mbw: number;
  feedStatus: HarvestDayFeedStatus;
  cycleId?: string;
  cycleName?: string;
  pondCycleId?: string;
}

export interface HarvestLineInput {
  biomass?: number | string | null;
  size?: number | string | null;
  subBiomass?: number | string | null;
  subSize?: number | string | null;
  harvestType?: HarvestType;
  partialHarvestNumber?: number;
  harvestReferenceSamplingId?: string | null;
  harvestReferenceSamplingDate?: string | null;
  harvestReferenceMbw?: number | string | null;
}

export interface HarvestDraftLineInput {
  biomass?: string | null;
  size?: string | null;
  price?: string | null;
  subBiomass?: string | null;
  subSize?: string | null;
  subPrice?: string | null;
}

export interface AutoFilledHarvestSize {
  value: string;
  date: string;
}

export const clearUntouchedAutoFilledHarvestSize = (
  currentSize: string,
  autoFilled?: AutoFilledHarvestSize,
): string => autoFilled && currentSize === autoFilled.value ? '' : currentSize;

export const refreshAutoFilledHarvestSize = (
  currentSize: string,
  autoFilled: AutoFilledHarvestSize | undefined,
  suggestedSize: string,
  samplingDate: string,
): { size: string; autoFilled?: AutoFilledHarvestSize } => {
  const isUntouchedAutoFill = Boolean(autoFilled && currentSize === autoFilled.value);
  if (!isUntouchedAutoFill && currentSize) return { size: currentSize };
  return { size: suggestedSize, autoFilled: { value: suggestedSize, date: samplingDate } };
};

const hasDraftValue = (value: string | null | undefined): boolean => Boolean(value?.trim());

export const hasHarvestDraftData = (
  draft: HarvestDraftLineInput,
  autoFilledMainSize = false,
): boolean => (
  hasDraftValue(draft.biomass)
  || (!autoFilledMainSize && hasDraftValue(draft.size))
  || hasDraftValue(draft.price)
  || hasDraftValue(draft.subBiomass)
  || hasDraftValue(draft.subSize)
  || hasDraftValue(draft.subPrice)
);

export const getInvalidHarvestDraftLine = (
  draft: HarvestDraftLineInput,
  autoFilledMainSize = false,
): 'main' | 'secondary' | null => {
  const valid = (value: string | null | undefined) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0;
  };
  const mainStarted = hasDraftValue(draft.biomass)
    || (!autoFilledMainSize && hasDraftValue(draft.size))
    || hasDraftValue(draft.price);
  const secondaryStarted = hasDraftValue(draft.subBiomass)
    || hasDraftValue(draft.subSize)
    || hasDraftValue(draft.subPrice);

  if (mainStarted && !(valid(draft.biomass) && valid(draft.size) && valid(draft.price))) return 'main';
  if (secondaryStarted && !(valid(draft.subBiomass) && valid(draft.subSize) && valid(draft.subPrice))) return 'secondary';
  return null;
};

export const stripOrphanAutoFilledHarvestSize = <T extends HarvestDraftLineInput>(
  draft: T,
  autoFilledMainSize: boolean,
): T => {
  const mainHasExplicitData = hasDraftValue(draft.biomass) || hasDraftValue(draft.price);
  return autoFilledMainSize && !mainHasExplicitData
    ? { ...draft, size: '' }
    : draft;
};

export interface HarvestTrackingPond extends SharedPond {
  partialHarvestCount?: number | string | null;
  postHarvestBaselineDate?: string | null;
  postHarvestRemainingBiomass?: number | string | null;
  postHarvestRemainingPopulation?: number | string | null;
  postHarvestReferenceSamplingId?: string | null;
  postHarvestReferenceSamplingDate?: string | null;
  postHarvestReferenceMbw?: number | string | null;
}

export interface HarvestRecordForReadiness {
  cycleId?: string | null;
  date?: string;
  voided?: boolean;
  ponds?: (HarvestLineInput & {
    pondId?: string | null;
    pondCycleId?: string | null;
    cycleId?: string | null;
  })[] | null;
}

export interface PondCycleIdentity {
  id: string;
  pondCycleId?: string | null;
  cycleId?: string | null;
}

export const getHarvestDateSampling = (
  pond: Pick<SharedPond, 'samplings'>,
  harvestDate: string,
): SharedSampling | undefined => {
  const dateKey = String(harvestDate || '').slice(0, 10);
  if (!dateKey) return undefined;

  return [...(pond.samplings || [])]
    .reverse()
    .find((sampling) => (
      !isBaselineSampling(sampling)
      && String(sampling.date || '').slice(0, 10) === dateKey
      && getSamplingMbw(sampling) > 0
    ));
};

export const buildHarvestDateSampling = (input: HarvestDateSamplingInput) => ({
  id: input.id,
  date: input.date,
  mbw: input.mbw,
  mortality: 0,
  feedEntryStatus: input.feedStatus,
  ...(input.feedStatus === 'fasted' ? { feed: 0 } : {}),
  ...(input.cycleId ? { cycleId: input.cycleId } : {}),
  ...(input.cycleName ? { cycleName: input.cycleName } : {}),
  ...(input.pondCycleId ? { pondCycleId: input.pondCycleId } : {}),
});

export const getSamplingSize = (sampling?: SharedSampling): number => {
  const mbw = getSamplingMbw(sampling);
  return mbw > 0 ? Math.round(1000 / mbw) : 0;
};

export const harvestSizeDiffersFromSampling = (
  harvestSize: number | string | null | undefined,
  sampling?: SharedSampling,
  threshold = 0.2,
): boolean => {
  const sampledSize = getSamplingSize(sampling);
  const enteredSize = Math.max(0, toFiniteNumber(harvestSize));
  if (sampledSize <= 0 || enteredSize <= 0) return false;
  return Math.abs(enteredSize - sampledSize) / sampledSize > threshold;
};

export const calculateHarvestRemoval = (harvest: HarvestLineInput) => {
  const mainBiomass = Math.max(0, toFiniteNumber(harvest.biomass));
  const subBiomass = Math.max(0, toFiniteNumber(harvest.subBiomass));
  const mainSize = Math.max(0, toFiniteNumber(harvest.size));
  const subSize = Math.max(0, toFiniteNumber(harvest.subSize));

  return {
    biomass: mainBiomass + subBiomass,
    population: (mainBiomass * mainSize) + (subBiomass * subSize),
  };
};

export const getNextPartialHarvestNumber = (pond: Pick<HarvestTrackingPond, 'partialHarvestCount'>): number =>
  Math.max(0, Math.floor(toFiniteNumber(pond.partialHarvestCount))) + 1;

export const hasFinalHarvestForPondCycle = (
  records: HarvestRecordForReadiness[],
  pond: PondCycleIdentity,
): boolean => records.some((record) =>
  (record.ponds || []).some((harvestPond) => {
    if (record.voided || harvestPond.harvestType !== 'final') return false;
    const matchesPond = harvestPond.pondId === pond.id || (
      Boolean(pond.pondCycleId) && harvestPond.pondCycleId === pond.pondCycleId
    );
    if (!matchesPond) return false;
    if (pond.pondCycleId && harvestPond.pondCycleId && pond.pondCycleId !== harvestPond.pondCycleId) return false;
    const recordCycleId = harvestPond.cycleId || record.cycleId;
    return !pond.cycleId || !recordCycleId || recordCycleId === pond.cycleId;
  })
);

/** Resolve old records too, without changing pond visibility or finance posting dates. */
export const withFinalHarvestDates = <T extends PondCycleIdentity>(pond: T, records: HarvestRecordForReadiness[]): T & { finalHarvestDates: string[] } => ({
  ...pond,
  finalHarvestDates: records.filter(record => record.date && hasFinalHarvestForPondCycle([record], pond))
    .map(record => record.date!).sort(),
});

interface IndexedFinalHarvestEntry {
  recordIndex: number;
  date: string;
  pondCycleId: string | null;
  cycleId: string | null;
}

export type FinalHarvestDateLookup = <T extends PondCycleIdentity>(
  pond: T,
) => T & { finalHarvestDates: string[] };

const appendIndexedFinalHarvestEntry = (
  index: Map<string, IndexedFinalHarvestEntry[]>,
  key: string,
  entry: IndexedFinalHarvestEntry,
) => {
  const existing = index.get(key);
  if (existing) existing.push(entry);
  else index.set(key, [entry]);
};

/**
 * Index final harvest records in a single O(H * L) pass so matching across P ponds
 * runs in O(P + H * L) instead of O(P * H * L), preserving withFinalHarvestDates semantics.
 */
export const createFinalHarvestDateLookup = (
  records: readonly HarvestRecordForReadiness[],
): FinalHarvestDateLookup => {
  const byPondId = new Map<string, IndexedFinalHarvestEntry[]>();
  const byPondCycleId = new Map<string, IndexedFinalHarvestEntry[]>();

  for (let recordIndex = 0; recordIndex < records.length; recordIndex++) {
    const record = records[recordIndex];
    if (!record || record.voided || !record.date) continue;
    const lines = record.ponds;
    if (!lines || lines.length === 0) continue;
    const date = record.date;
    const recordCycleId = record.cycleId || null;

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const harvestPond = lines[lineIndex];
      if (!harvestPond || harvestPond.harvestType !== 'final') continue;
      const hasPondId = typeof harvestPond.pondId === 'string';
      const pondCycleId = harvestPond.pondCycleId || null;
      if (!hasPondId && !pondCycleId) continue;

      const entry: IndexedFinalHarvestEntry = {
        recordIndex,
        date,
        pondCycleId,
        cycleId: harvestPond.cycleId || recordCycleId,
      };
      if (hasPondId) appendIndexedFinalHarvestEntry(byPondId, harvestPond.pondId!, entry);
      if (pondCycleId) appendIndexedFinalHarvestEntry(byPondCycleId, pondCycleId, entry);
    }
  }

  return <T extends PondCycleIdentity>(pond: T): T & { finalHarvestDates: string[] } => {
    const pondIdEntries = typeof pond.id === 'string' ? byPondId.get(pond.id) : undefined;
    const pondCycleEntries = pond.pondCycleId ? byPondCycleId.get(pond.pondCycleId) : undefined;
    if (!pondIdEntries && !pondCycleEntries) {
      return { ...pond, finalHarvestDates: [] };
    }

    const dates: string[] = [];
    let firstMatchedRecordIndex = -1;
    let matchedRecordIndices: Set<number> | null = null;
    const pondCycleId = pond.pondCycleId || null;
    const pondCycleKey = pond.cycleId || null;

    const collect = (entries: IndexedFinalHarvestEntry[] | undefined) => {
      if (!entries) return;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (pondCycleId && entry.pondCycleId && pondCycleId !== entry.pondCycleId) continue;
        if (pondCycleKey && entry.cycleId && entry.cycleId !== pondCycleKey) continue;

        if (firstMatchedRecordIndex === -1) {
          firstMatchedRecordIndex = entry.recordIndex;
          dates.push(entry.date);
        } else if (entry.recordIndex === firstMatchedRecordIndex) {
          continue;
        } else {
          if (!matchedRecordIndices) {
            matchedRecordIndices = new Set<number>([firstMatchedRecordIndex]);
          }
          if (matchedRecordIndices.has(entry.recordIndex)) continue;
          matchedRecordIndices.add(entry.recordIndex);
          dates.push(entry.date);
        }
      }
    };

    collect(pondIdEntries);
    collect(pondCycleEntries);
    if (dates.length > 1) dates.sort();
    return { ...pond, finalHarvestDates: dates };
  };
};

/** Attach final harvest dates across a batch of ponds in O(P + H * L). */
export const attachFinalHarvestDatesToPonds = <T extends PondCycleIdentity>(
  ponds: readonly T[],
  records: readonly HarvestRecordForReadiness[],
): Array<T & { finalHarvestDates: string[] }> => {
  if (ponds.length === 0) return [];
  if (records.length === 0) {
    return ponds.map((pond) => ({ ...pond, finalHarvestDates: [] }));
  }
  const lookup = createFinalHarvestDateLookup(records);
  return ponds.map((pond) => lookup(pond));
};

export const withHarvestReference = <T extends HarvestLineInput>(
  pond: HarvestTrackingPond,
  harvest: T,
  harvestDate?: string,
  timeZone?: string,
): T => {
  const referenceSampling = calculatePondMetricsWithHarvest(pond, timeZone, harvestDate ? {
    now: harvestDate,
    currentDateKey: harvestDate,
  } : {}).latestValidMbwSampling;
  return {
    ...harvest,
    harvestReferenceSamplingId: referenceSampling?.id || null,
    harvestReferenceSamplingDate: referenceSampling?.date || null,
    harvestReferenceMbw: getSamplingMbw(referenceSampling),
  };
};

export const applyHarvestImpactToPond = <T extends HarvestTrackingPond>(
  pond: T,
  harvest: HarvestLineInput,
  harvestDate: string,
  assignedPartialNumber?: number,
  timeZone?: string,
): T => {
  const removal = calculateHarvestRemoval(harvest);
  const metrics = calculatePondMetricsWithHarvest(pond, timeZone, {
    now: harvestDate,
    currentDateKey: harvestDate,
  });
  const referenceSampling = metrics.latestValidMbwSampling;
  const referenceMbw = getSamplingMbw(referenceSampling) || metrics.latestMbw;
  const remainingPopulation = Math.max(0, metrics.currentPopulation - removal.population);
  const isPartial = harvest.harvestType === 'partial';
  const partialHarvestCount = isPartial
    ? Math.max(
        Math.floor(toFiniteNumber(pond.partialHarvestCount)),
        assignedPartialNumber || getNextPartialHarvestNumber(pond),
      )
    : Math.max(0, Math.floor(toFiniteNumber(pond.partialHarvestCount)));

  return {
    ...pond,
    finalHarvestDates: harvest.harvestType === 'final' ? [...(pond.finalHarvestDates || []), harvestDate].sort() : (pond.finalHarvestDates || []),
    totalHarvestedBiomass: toFiniteNumber(pond.totalHarvestedBiomass) + removal.biomass,
    totalHarvestedPopulation: toFiniteNumber(pond.totalHarvestedPopulation) + removal.population,
    partialHarvestCount,
    postHarvestBaselineDate: harvestDate,
    postHarvestRemainingBiomass: (remainingPopulation * referenceMbw) / 1000,
    postHarvestRemainingPopulation: remainingPopulation,
    postHarvestReferenceSamplingId: referenceSampling?.id || null,
    postHarvestReferenceSamplingDate: referenceSampling?.date || null,
    postHarvestReferenceMbw: referenceMbw,
  } as T;
};

export const reverseHarvestImpactOnPond = <T extends HarvestTrackingPond>(
  pond: T,
  harvest: HarvestLineInput,
  harvestDate?: string,
): T => {
  const finalHarvestDates = [...(pond.finalHarvestDates || [])];
  if (harvest.harvestType === 'final') {
    const index = harvestDate ? finalHarvestDates.indexOf(harvestDate) : finalHarvestDates.length - 1;
    if (index >= 0) finalHarvestDates.splice(index, 1);
  }
  const removal = calculateHarvestRemoval(harvest);
  const hasBiomassBaseline = pond.postHarvestRemainingBiomass !== undefined && pond.postHarvestRemainingBiomass !== null;
  const hasPopulationBaseline = pond.postHarvestRemainingPopulation !== undefined && pond.postHarvestRemainingPopulation !== null;
  const referenceMbw = toFiniteNumber(pond.postHarvestReferenceMbw);
  const biomassToRestore = referenceMbw > 0
    ? (removal.population * referenceMbw) / 1000
    : removal.biomass;

  return {
    ...pond,
    finalHarvestDates,
    totalHarvestedBiomass: Math.max(0, toFiniteNumber(pond.totalHarvestedBiomass) - removal.biomass),
    totalHarvestedPopulation: Math.max(0, toFiniteNumber(pond.totalHarvestedPopulation) - removal.population),
    ...(hasBiomassBaseline
      ? { postHarvestRemainingBiomass: toFiniteNumber(pond.postHarvestRemainingBiomass) + biomassToRestore }
      : {}),
    ...(hasPopulationBaseline
      ? { postHarvestRemainingPopulation: toFiniteNumber(pond.postHarvestRemainingPopulation) + removal.population }
      : {}),
  } as T;
};
