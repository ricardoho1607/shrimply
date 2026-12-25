import {
  getEnterprisePondStatus,
  type EnterprisePond,
  type EnterprisePondRisk,
} from '../../../shared/enterpriseBlocks';

export type EnterprisePondStatusResolver<TPond extends EnterprisePond = EnterprisePond> = (
  pond: TPond,
  timeZone?: string,
  asOf?: Date,
) => { risk: EnterprisePondRisk };

interface CachedToneEntry {
  risk: EnterprisePondRisk;
  timeZone: string | undefined;
  farmDay: string;
}

export interface EnterprisePondToneCache<TPond extends EnterprisePond = EnterprisePond> {
  getTone: (
    pond: TPond,
    timeZone: string | undefined,
    farmDay: string,
    asOf?: Date,
  ) => EnterprisePondRisk;
}

/**
 * Lazily caches getEnterprisePondStatus(pond, timeZone).risk per pond object reference.
 * Entries invalidate automatically whenever the pond object ref changes, timeZone changes,
 * or the farm calendar day rolls over at midnight.
 */
export function createEnterprisePondToneCache<TPond extends EnterprisePond = EnterprisePond>(
  resolveStatus: EnterprisePondStatusResolver<TPond> = getEnterprisePondStatus,
): EnterprisePondToneCache<TPond> {
  const cache = new WeakMap<TPond, CachedToneEntry>();

  return {
    getTone(pond, timeZone, farmDay, asOf) {
      const cached = cache.get(pond);
      if (cached && cached.timeZone === timeZone && cached.farmDay === farmDay) {
        return cached.risk;
      }
      const risk = resolveStatus(pond, timeZone, asOf).risk;
      cache.set(pond, { risk, timeZone, farmDay });
      return risk;
    },
  };
}

export function groupEnterprisePondsByBlock<TPond extends { blockId?: string | null }>(
  ponds: readonly TPond[],
): { byBlockId: Map<string, TPond[]>; unassigned: TPond[] } {
  const byBlockId = new Map<string, TPond[]>();
  const unassigned: TPond[] = [];
  for (const pond of ponds) {
    if (!pond.blockId) {
      unassigned.push(pond);
      continue;
    }
    let list = byBlockId.get(pond.blockId);
    if (!list) {
      list = [];
      byBlockId.set(pond.blockId, list);
    }
    list.push(pond);
  }
  return { byBlockId, unassigned };
}
