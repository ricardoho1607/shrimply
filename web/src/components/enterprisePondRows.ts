import type { EnterprisePond, FarmBlock } from '../../../shared/enterpriseBlocks';
import type { EnterpriseCycleRecord } from '../../../shared/enterpriseCycles';

// Start with ponds so a missing cycle or deleted block cannot hide a record.
export function groupEnterprisePonds(
  ponds: EnterprisePond[], blocks: FarmBlock[], cycles: EnterpriseCycleRecord[],
) {
  const byCycle = new Map(cycles.map(cycle => [cycle.id, cycle]));
  const byBlock = new Map<string | null, Map<string | null, EnterprisePond[]>>();
  for (const block of blocks) byBlock.set(block.id, new Map());
  byBlock.set(null, new Map());
  for (const pond of ponds) {
    const group = byBlock.get(pond.blockId ?? null) ?? byBlock.get(null)!;
    const id = pond.cycleId ?? null;
    if (!group.has(id)) group.set(id, []);
    group.get(id)!.push(pond);
  }
  return [...blocks, null].flatMap(block =>
    Array.from(byBlock.get(block?.id ?? null)!, ([id, records]) => ({
      key: JSON.stringify([block?.id, id]),
      block,
      cycle: id ? byCycle.get(id) : undefined,
      visiblePonds: records.sort((a, b) => a.pondName.localeCompare(b.pondName, undefined, { numeric: true })),
    })),
  );
}
