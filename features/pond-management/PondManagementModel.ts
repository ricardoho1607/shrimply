import { type MortalityObservationType } from "../../app/store/pondStore";
export interface FormData {
  pondName: string;
  pondArea: string;
  blockId: string;
  density: string;
  supplier: string;
  plValue: string;
  docStart: Date;
  cycleStartMode: 'new' | 'midcycle';
  baselineDate: Date;
  baselineMbw: string;
  baselineEstimatedPopulation: string;
  baselineSurvivalRate: string;
  baselineCumulativeFeed: string;
  cyclePondId: string;
  cycleId: string;
  cycleTargetMode: 'existing' | 'new';
  newCycleName: string;
  selectedPond: string;
  mbw: string;
  feed: string;
  samplingDate: Date;
  mortalityObservationType: MortalityObservationType;
  mortalityCount: string;
  siponShift: 'morning' | 'evening';
  siphonedCount: string;
  mortalCount: string;
  mortalityDate: Date;
  mortalityNotes: string;
}

export const pondNameCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

const sortName = (pond: { pondName: string }) => pond.pondName.replace(/\s+/g, '');

export const compareByPondName = (
  first: { pondName: string },
  second: { pondName: string }
) => pondNameCollator.compare(sortName(first), sortName(second));

// The full sequence preserves ties and duplicate IDs. JSON keeps arbitrary names unambiguous.
export const pondNameOrderKey = (ponds: readonly { pondName: string }[]) =>
  JSON.stringify(ponds.map(sortName));

export function sortedPondIndices(key: string): readonly number[] {
  const names: string[] = JSON.parse(key);
  return names.map((_, index) => index).sort((a, b) => pondNameCollator.compare(names[a], names[b]));
}

// Partitioning a stable sort preserves the same order as sorting each group separately.
export function groupPondsByCycle<T>(
  ponds: readonly T[],
  order: readonly number[],
  isActive: (pond: T) => boolean
) {
  const activePonds: T[] = [];
  const endedPonds: T[] = [];
  for (const index of order) {
    const pond = ponds[index];
    (isActive(pond) ? activePonds : endedPonds).push(pond);
  }
  return { activePonds, endedPonds };
}
