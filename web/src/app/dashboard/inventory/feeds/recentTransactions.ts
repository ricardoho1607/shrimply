import { storedDate } from '../../../../lib/storedDate';
import type { InventoryItem, StockHistory, UsageHistory } from './InventoryFeedsModel';

const limit = 10;

type Candidate = {
  item: InventoryItem;
  itemType: 'feed' | 'additive';
  entry: StockHistory | UsageHistory;
  type: 'Stock In' | 'Usage';
  createdAt: number;
};

export function recentTransactions(
  feeds: InventoryItem[],
  additives: InventoryItem[],
  formatDate: (value: unknown) => string,
) {
  const active: Candidate[] = [];
  const audit: Candidate[] = [];

  function retain(
    rows: Candidate[],
    item: InventoryItem,
    itemType: Candidate['itemType'],
    entry: Candidate['entry'],
    type: Candidate['type'],
  ) {
    const createdAt = storedDate(entry.createdAt)?.getTime() ?? storedDate(entry.date)?.getTime() ?? 0;
    if (rows.length === limit && createdAt <= rows[limit - 1].createdAt) return;

    // Insert after ties to preserve the original stable sort's traversal order.
    let index = rows.length;
    while (index > 0 && rows[index - 1].createdAt < createdAt) index--;
    rows.splice(index, 0, { item, itemType, entry, type, createdAt });
    if (rows.length > limit) rows.pop();
  }

  function collect(items: InventoryItem[], itemType: Candidate['itemType']) {
    for (const item of items) {
      for (const entry of item.stockInHistory || []) {
        retain(entry.voided ? audit : active, item, itemType, entry, 'Stock In');
      }
      for (const entry of item.usageHistory || []) {
        retain(active, item, itemType, entry, 'Usage');
      }
    }
  }

  function display({ item, itemType, entry, type, createdAt }: Candidate, voided: boolean) {
    return {
      id: entry.id,
      type,
      itemType,
      name: item.itemName,
      date: formatDate(entry.date),
      quantity: entry.quantity,
      unit: item.unit || 'kg',
      createdAt,
      ...(type === 'Stock In' ? { voided } : {}),
    };
  }

  collect(feeds, 'feed');
  collect(additives, 'additive');
  return {
    activeRecentTransactions: active.map(row => display(row, false)),
    voidedRecentTransactions: audit.map(row => display(row, true)),
  };
}
