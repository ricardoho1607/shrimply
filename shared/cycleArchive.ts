export function buildCycleArchiveRows<T extends { id: string }, V extends number | string>(
  cycles: readonly T[],
  ponds: readonly { cycleId?: string; totalHarvestedBiomass?: V | null }[],
  toKg: (value: V | 0) => number,
) {
  const totals = new Map<string, { pondCount: number; harvestedKg: number }>();
  for (const cycle of cycles) {
    totals.set(cycle.id, { pondCount: 0, harvestedKg: 0 });
  }

  for (const pond of ponds) {
    const { cycleId } = pond;
    if (cycleId === undefined) continue;
    const entry = totals.get(cycleId);
    if (!entry) continue;
    entry.pondCount++;
    entry.harvestedKg += toKg(pond.totalHarvestedBiomass || 0);
  }

  return cycles.map(cycle => ({ cycle, ...totals.get(cycle.id)! }));
}
