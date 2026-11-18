import { DAILY_FEED_USAGE_SOURCE, isDailyFeedUsage, type DailyFeedUsageLike } from './feedInventoryUsage';
import { normalizeFarmDateKey } from './farmDate';

export type InventoryHistoryKind = 'purchase' | 'usage';

interface HistoryRecord extends DailyFeedUsageLike {
  id?: string;
  price?: number;
  expiry?: string;
  voided?: boolean;
  treatmentMixId?: string;
  transfer?: boolean;
}

export function canEditInventoryHistory(kind: InventoryHistoryKind, record: HistoryRecord) {
  if (!record.id || record.voided || record.treatmentMixId || record.transfer ||
    record.source === 'treatmentMixProduction' || record.source === 'treatmentMixApplication') return false;
  if (kind === 'purchase') return true;
  return Number(record.quantity) > 0 && !record.feedRecordId && record.source !== DAILY_FEED_USAGE_SOURCE &&
    !isDailyFeedUsage(record, record.pondId as string, record.date as string);
}

export function inventoryHistoryFields(kind: InventoryHistoryKind, record: HistoryRecord, timeZone?: string) {
  return {
    quantity: String(record.quantity ?? ''),
    date: normalizeFarmDateKey(record.date, timeZone) || '',
    notes: typeof record.notes === 'string' ? record.notes : '',
    price: kind === 'purchase' ? String(record.price ?? '') : '',
    expiry: kind === 'purchase' ? normalizeFarmDateKey(record.expiry, timeZone) || '' : '',
  };
}

export function startInventoryHistoryEdit(kind: InventoryHistoryKind, record: HistoryRecord & { id: string }, timeZone?: string) {
  const before = inventoryHistoryFields(kind, record, timeZone);
  return { kind, recordId: record.id, before, fields: before };
}

export type InventoryHistoryEdit = ReturnType<typeof startInventoryHistoryEdit>;
