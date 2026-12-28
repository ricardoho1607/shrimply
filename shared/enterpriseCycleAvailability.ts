import {
  getEnterpriseCyclePlannedPonds,
  isEnterpriseCycleOpen,
  type EnterpriseCyclePondRecord,
  type EnterpriseCycleRecord,
  type EnterprisePhysicalPondRecord,
} from './enterpriseCycles';

interface RunMatcherIndex {
  byPhysicalPondId: Set<string>;
  byRunId: Set<string>;
  byBlockAndName: Map<string | null, Set<string>>;
}

interface IndexedPhysicalPond<TPhysicalPond extends EnterprisePhysicalPondRecord> {
  pond: TPhysicalPond;
  order: number;
}

export interface EnterpriseCycleAvailability<
  TBlock extends { id: string },
  TCycle extends EnterpriseCycleRecord,
  TPhysicalPond extends EnterprisePhysicalPondRecord,
> {
  availableBlocks: TBlock[];
  openCycleByBlockId: Map<string, TCycle>;
  getBlockOptions: (
    editingCycle?: Pick<EnterpriseCycleRecord, 'id' | 'blockIds' | 'blockId'> | null,
  ) => TBlock[];
  getAvailablePondsForBlock: (blockId: string) => TPhysicalPond[];
  getUnstartedPondsForCycle: (cycle: EnterpriseCycleRecord) => TPhysicalPond[];
}

const EMPTY_STRING_SET = new Set<string>();

const createRunMatcherIndex = (): RunMatcherIndex => ({
  byPhysicalPondId: new Set<string>(),
  byRunId: new Set<string>(),
  byBlockAndName: new Map<string | null, Set<string>>(),
});

const addRunToIndex = (index: RunMatcherIndex, run: EnterpriseCyclePondRecord): void => {
  if (typeof run.physicalPondId === 'string') {
    index.byPhysicalPondId.add(run.physicalPondId);
  }
  if (typeof run.previousCyclePondId === 'string') {
    index.byPhysicalPondId.add(run.previousCyclePondId);
  }
  if (typeof run.id === 'string') {
    index.byRunId.add(run.id);
  }
  if (typeof run.pondName === 'string' && run.pondName) {
    const blockKey = run.blockId || null;
    let names = index.byBlockAndName.get(blockKey);
    if (!names) {
      names = new Set<string>();
      index.byBlockAndName.set(blockKey, names);
    }
    names.add(run.pondName.trim().toLowerCase());
  }
};

const matchesRunIndex = (
  pond: EnterprisePhysicalPondRecord,
  index: RunMatcherIndex | undefined,
): boolean => {
  if (!index) return false;
  if (typeof pond.id === 'string' && index.byPhysicalPondId.has(pond.id)) return true;
  if (typeof pond.activePondId === 'string' && index.byRunId.has(pond.activePondId)) return true;
  if (typeof pond.pondName === 'string' && pond.pondName) {
    const names = index.byBlockAndName.get(pond.blockId || null);
    if (names?.has(pond.pondName.trim().toLowerCase())) return true;
  }
  return false;
};

// A single save only needs active runs and the selected cycle's history.
export const getUnstartedPondsForStocking = <T extends EnterprisePhysicalPondRecord>(
  cycle: EnterpriseCycleRecord,
  physicalPonds: T[],
  ponds: EnterpriseCyclePondRecord[],
): T[] => {
  const planned = getEnterpriseCyclePlannedPonds(cycle, physicalPonds, ponds);
  if (!planned.length) return [];

  const unavailable = createRunMatcherIndex();
  for (const run of ponds) {
    if (run.cycleStatus !== 'ended' || run.cycleId === cycle.id) {
      addRunToIndex(unavailable, run);
    }
  }
  return planned.filter((pond) => pond.status !== 'active' && !pond.activePondId
    && !matchesRunIndex(pond, unavailable));
};

/**
 * Precomputes enterprise cycle pond reservations and block availability in a
 * single linear pass so dashboards avoid re-scanning all open cycles and pond
 * runs for every block.
 */
export const buildEnterpriseCycleAvailability = <
  TBlock extends { id: string },
  TCycle extends EnterpriseCycleRecord,
  TPhysicalPond extends EnterprisePhysicalPondRecord,
>(
  blocks: TBlock[],
  openCycles: TCycle[],
  physicalPonds: TPhysicalPond[],
  ponds: EnterpriseCyclePondRecord[] = [],
): EnterpriseCycleAvailability<TBlock, TCycle, TPhysicalPond> => {
  const activeRunIndex = createRunMatcherIndex();
  const runsByCycleId = new Map<string, RunMatcherIndex>();
  const runBlockIdsByCycleId = new Map<string, Set<string>>();

  for (let i = 0; i < ponds.length; i += 1) {
    const run = ponds[i];
    if (run.cycleStatus !== 'ended') {
      addRunToIndex(activeRunIndex, run);
    }
    if (typeof run.cycleId === 'string') {
      let cycleRunIndex = runsByCycleId.get(run.cycleId);
      if (!cycleRunIndex) {
        cycleRunIndex = createRunMatcherIndex();
        runsByCycleId.set(run.cycleId, cycleRunIndex);
      }
      addRunToIndex(cycleRunIndex, run);

      if (run.blockId) {
        let blockIds = runBlockIdsByCycleId.get(run.cycleId);
        if (!blockIds) {
          blockIds = new Set<string>();
          runBlockIdsByCycleId.set(run.cycleId, blockIds);
        }
        blockIds.add(run.blockId);
      }
    }
  }

  const idlePonds: TPhysicalPond[] = [];
  const idlePondsById = new Map<string, IndexedPhysicalPond<TPhysicalPond>[]>();
  const idlePondsByBlockId = new Map<string, IndexedPhysicalPond<TPhysicalPond>[]>();

  for (let order = 0; order < physicalPonds.length; order += 1) {
    const pond = physicalPonds[order];
    if (pond.status === 'active' || pond.activePondId || matchesRunIndex(pond, activeRunIndex)) {
      continue;
    }

    idlePonds.push(pond);
    const entry: IndexedPhysicalPond<TPhysicalPond> = { pond, order };

    let byId = idlePondsById.get(pond.id);
    if (!byId) {
      byId = [];
      idlePondsById.set(pond.id, byId);
    }
    byId.push(entry);

    if (pond.blockId) {
      let byBlock = idlePondsByBlockId.get(pond.blockId);
      if (!byBlock) {
        byBlock = [];
        idlePondsByBlockId.set(pond.blockId, byBlock);
      }
      byBlock.push(entry);
    }
  }

  const getCycleBlockIdSet = (
    cycle: Pick<EnterpriseCycleRecord, 'id' | 'blockIds' | 'blockId'>,
  ): Set<string> => {
    if (cycle.blockIds?.length) {
      const ids = new Set<string>();
      for (let i = 0; i < cycle.blockIds.length; i += 1) {
        const blockId = cycle.blockIds[i];
        if (blockId) ids.add(blockId);
      }
      return ids;
    }
    if (cycle.blockId) return new Set([cycle.blockId]);
    return runBlockIdsByCycleId.get(cycle.id) || EMPTY_STRING_SET;
  };

  const computeUnstartedPondsForCycle = (
    cycle: Pick<EnterpriseCycleRecord, 'id' | 'plannedPondIds' | 'blockIds' | 'blockId'>,
  ): TPhysicalPond[] => {
    const cycleBlockIds = getCycleBlockIdSet(cycle);
    const cycleRunIndex = runsByCycleId.get(cycle.id);
    const matched: IndexedPhysicalPond<TPhysicalPond>[] = [];
    let inOrder = true;
    let lastOrder = -1;

    const pushIfUnstarted = (entry: IndexedPhysicalPond<TPhysicalPond>) => {
      if (matchesRunIndex(entry.pond, cycleRunIndex)) return;
      if (entry.order < lastOrder) inOrder = false;
      lastOrder = entry.order;
      matched.push(entry);
    };

    if (Array.isArray(cycle.plannedPondIds)) {
      const seenPondIds = new Set<string>();
      for (let i = 0; i < cycle.plannedPondIds.length; i += 1) {
        const pondId = cycle.plannedPondIds[i];
        if (seenPondIds.has(pondId)) continue;
        seenPondIds.add(pondId);
        const entries = idlePondsById.get(pondId);
        if (!entries) continue;
        for (let j = 0; j < entries.length; j += 1) {
          const entry = entries[j];
          if (cycleBlockIds.size === 0 || Boolean(entry.pond.blockId && cycleBlockIds.has(entry.pond.blockId))) {
            pushIfUnstarted(entry);
          }
        }
      }
    } else if (cycleBlockIds.size > 0) {
      for (const blockId of cycleBlockIds) {
        const entries = idlePondsByBlockId.get(blockId);
        if (!entries) continue;
        for (let j = 0; j < entries.length; j += 1) {
          pushIfUnstarted(entries[j]);
        }
      }
    } else {
      return [];
    }

    if (!inOrder) {
      matched.sort((first, second) => first.order - second.order);
    }
    return matched.map((entry) => entry.pond);
  };

  const reservedPondIds = new Set<string>();
  const unstartedPondsByCycle = new Map<EnterpriseCycleRecord, TPhysicalPond[]>();
  // null marks a block with overlapping open cycles so no ambiguous cycle is chosen.
  const stockingCandidateByBlockId = new Map<string, TCycle | null>();

  for (let i = 0; i < openCycles.length; i += 1) {
    const cycle = openCycles[i];
    if (!isEnterpriseCycleOpen(cycle)) continue;
    const unstarted = computeUnstartedPondsForCycle(cycle);
    unstartedPondsByCycle.set(cycle, unstarted);

    const blockIdsWithUnstarted = new Set<string>();
    for (let j = 0; j < unstarted.length; j += 1) {
      const pond = unstarted[j];
      reservedPondIds.add(pond.id);
      if (typeof pond.blockId === 'string') {
        blockIdsWithUnstarted.add(pond.blockId);
      }
    }

    for (const blockId of blockIdsWithUnstarted) {
      if (stockingCandidateByBlockId.has(blockId)) {
        stockingCandidateByBlockId.set(blockId, null);
      } else {
        stockingCandidateByBlockId.set(blockId, cycle);
      }
    }
  }

  const availablePondsByBlockId = new Map<string, TPhysicalPond[]>();
  for (let i = 0; i < idlePonds.length; i += 1) {
    const pond = idlePonds[i];
    if (reservedPondIds.has(pond.id)) continue;
    if (typeof pond.blockId !== 'string') continue;
    let blockPonds = availablePondsByBlockId.get(pond.blockId);
    if (!blockPonds) {
      blockPonds = [];
      availablePondsByBlockId.set(pond.blockId, blockPonds);
    }
    blockPonds.push(pond);
  }

  const availableBlocks = blocks.filter((block) => availablePondsByBlockId.has(block.id));

  const openCycleByBlockId = new Map<string, TCycle>();
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (availablePondsByBlockId.has(block.id)) continue;
    const candidate = stockingCandidateByBlockId.get(block.id);
    if (candidate) openCycleByBlockId.set(block.id, candidate);
  }

  const getBlockOptions = (
    editingCycle?: Pick<EnterpriseCycleRecord, 'id' | 'blockIds' | 'blockId'> | null,
  ): TBlock[] => {
    if (!editingCycle) return availableBlocks;
    const currentBlockIds = getCycleBlockIdSet(editingCycle);
    if (currentBlockIds.size === 0) return availableBlocks;
    return blocks.filter((block) => currentBlockIds.has(block.id) || availablePondsByBlockId.has(block.id));
  };

  const getAvailablePondsForBlock = (blockId: string): TPhysicalPond[] => {
    const pondsForBlock = availablePondsByBlockId.get(blockId);
    return pondsForBlock ? pondsForBlock.slice() : [];
  };

  const getUnstartedPondsForCycle = (cycle: EnterpriseCycleRecord): TPhysicalPond[] => {
    const cached = unstartedPondsByCycle.get(cycle);
    return (cached ?? computeUnstartedPondsForCycle(cycle)).slice();
  };

  return {
    availableBlocks,
    openCycleByBlockId,
    getBlockOptions,
    getAvailablePondsForBlock,
    getUnstartedPondsForCycle,
  };
};
