import type { EnterprisePond, FarmBlock } from './enterpriseBlocks';
import type { EnterpriseCycleRecord, EnterprisePhysicalPondRecord } from './enterpriseCycles';
import { createPondNameComparator } from './pondNameSort';

// Start with ponds so a missing cycle or deleted block cannot hide a record.
export function groupEnterprisePonds<P extends EnterprisePond, C extends EnterpriseCycleRecord>(
  ponds: P[], blocks: FarmBlock[], cycles: C[],
) {
  const byCycle = new Map(cycles.map(cycle => [cycle.id, cycle]));
  const byBlock = new Map<string | null, Map<string | null, P[]>>();
  for (const block of blocks) byBlock.set(block.id, new Map());
  byBlock.set(null, new Map());
  for (const pond of ponds) {
    const group = byBlock.get(pond.blockId ?? null) ?? byBlock.get(null)!;
    const id = pond.cycleId ?? null;
    if (!group.has(id)) group.set(id, []);
    group.get(id)!.push(pond);
  }
  const comparePondNames = createPondNameComparator();
  return [...blocks, null].flatMap(block =>
    Array.from(byBlock.get(block?.id ?? null)!, ([id, records]) => ({
      key: JSON.stringify([block?.id, id]),
      block,
      cycle: id ? byCycle.get(id) : undefined,
      visiblePonds: records.sort(comparePondNames),
    })),
  );
}

export function groupInactivePonds<P extends EnterprisePhysicalPondRecord & { pondName: string }>(
  blocks: FarmBlock[], ponds: P[], activeIds: ReadonlySet<string>, activeNames: ReadonlySet<string>,
) {
  const byBlock = new Map<string, P[]>();
  for (const block of blocks) byBlock.set(block.id, []);
  for (const pond of ponds) {
    if (pond.blockId == null) continue;
    const group = byBlock.get(pond.blockId);
    if (!group || pond.status === 'active' || pond.activePondId || activeIds.has(pond.id)
      || activeNames.has(pond.pondName.trim().toLowerCase())) continue;
    group.push(pond);
  }
  const compare = createPondNameComparator();
  for (const group of byBlock.values()) group.sort(compare);
  // Duplicate block rows used to receive independent arrays from filter().
  const hasDuplicates = blocks.length !== byBlock.size;
  return blocks.map(block => {
    const group = byBlock.get(block.id)!;
    return { block, inactivePonds: hasDuplicates ? group.slice() : group };
  });
}
