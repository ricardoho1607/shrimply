import { buildDailyFeedRecordId, DAILY_FEED_USAGE_SOURCE, getDailyFeedUsageTotal, isDailyFeedUsage, type FeedAllocation, type DailyFeedUsageLike } from './feedInventoryUsage';
import { getUsageReturnCost } from './financeIntegrity';

export interface DailyFeedIntent { pondId: string; date: string; allocations: FeedAllocation[]; previousFeedIds: string[]; feedingResponse?: string | null }
export interface DailyFeedStock {
  totalStock?: number;
  totalCost?: number;
  usageHistory?: (DailyFeedUsageLike & { id?: string })[];
}

/** Calculate one ledger adjustment from authoritative usage for both web and mobile. */
export function reconcileDailyFeedStockAdjustment(stock: DailyFeedStock, desired: number, intent: DailyFeedIntent, operationId: string) {
  if (!Number.isFinite(desired) || desired < 0) throw new Error('Invalid daily feed quantity');
  const history = stock.usageHistory || [];
  const delta = desired - getDailyFeedUsageTotal(history, intent.pondId, intent.date);
  if (Math.abs(delta) < 0.000001) return null;
  const available = stock.totalStock;
  const cost = stock.totalCost;
  if (typeof available !== 'number' || !Number.isFinite(available) || available < 0
    || typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0) {
    throw new Error('Inventory quantity or cost is missing or invalid');
  }
  if (delta > available + 0.000001) throw new Error('Insufficient inventory stock');
  const unitPrice = delta > 0 ? cost / available
    : getUsageReturnCost(history.filter(row => isDailyFeedUsage(row, intent.pondId, intent.date)), -delta).unitPrice;
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error('Inventory cost is missing');
  return {
    totalStock: Math.max(0, available - delta),
    totalCost: Math.max(0, cost - delta * unitPrice),
    usage: {
      id: operationId, pondId: intent.pondId, date: intent.date, quantity: delta, unitPrice, totalCost: delta * unitPrice,
      source: DAILY_FEED_USAGE_SOURCE, feedRecordId: buildDailyFeedRecordId(intent.pondId, intent.date),
    },
  };
}

/** Reconcile against authoritative usage, never a device's precomputed delta. */
export function reconcileDailyFeedStock(stock: DailyFeedStock, desired: number, intent: DailyFeedIntent, operationId: string) {
  const adjustment = reconcileDailyFeedStockAdjustment(stock, desired, intent, operationId);
  if (!adjustment) return null;
  return {
    totalStock: adjustment.totalStock,
    totalCost: adjustment.totalCost,
    usageHistory: [...(stock.usageHistory || []), adjustment.usage],
  };
}

/** Preserve pending desired feed totals when a server snapshot replaces local ponds. */
export function overlayDailyFeedIntents<T extends { id: string; samplings: { id: string; date: string; feedData?: unknown; isBaselineEstimate?: boolean; source?: string }[] }>(ponds: T[], intents: DailyFeedIntent[]): T[] {
  if (!intents.length) return ponds;

  const byPond = new Map<string, DailyFeedIntent[]>();
  for (const intent of intents) {
    const pending = byPond.get(intent.pondId);
    if (pending) pending.push(intent);
    else byPond.set(intent.pondId, [intent]);
  }

  return ponds.map(pond => {
    const pending = byPond.get(pond.id);
    if (!pending) return pond;

    // Replay in queue order so later edits can replace rows appended by earlier ones.
    const samplings = [...pond.samplings];
    for (const intent of pending) {
      const index = samplings.findIndex(row => row.date === intent.date && row.feedData && !row.isBaselineEstimate && row.source !== 'midcycle_onboarding');
      const feedData = {
        totalDailyFeed: intent.allocations.reduce((sum, row) => sum + row.quantityKg, 0).toFixed(2),
        feedAllocations: intent.allocations,
        inventoryFeedId: intent.allocations.length === 1 ? intent.allocations[0].inventoryFeedId : null,
        feedingResponse: intent.feedingResponse ?? null,
      };
      if (index >= 0) samplings[index] = { ...samplings[index], feedData };
      else samplings.push({ id: `feed-${intent.date}`, date: intent.date, mbw: 0, mortality: 0, feed: 0, feedData } as T['samplings'][number]);
    }
    return { ...pond, samplings };
  });
}
