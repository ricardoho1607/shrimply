import { normalizeFarmDateKey } from './farmDate';
import { buildInventoryExpense, financeSyncDocumentId, type SupplierReturnRecord } from './financeSync';

export interface BulkReturnFeed {
  id: string;
  feedName?: string;
  itemName?: string;
  unit?: string;
  archived?: boolean;
  inventoryKind?: string;
  totalStock: number;
  stockInHistory: { id: string; date: unknown; quantity: number; price: number; source?: string; voided?: boolean }[];
  supplierReturnHistory?: SupplierReturnRecord[];
  financeEntries?: Record<string, { reference: string; amount: number; voided?: boolean }>;
}

export interface BulkReturnLine {
  itemId: string;
  purchaseId: string;
  quantity: number;
  amount: number;
}

export function bulkReturnOptions(feeds: BulkReturnFeed[], date: string, decimals: number, timeZone?: string) {
  const scale = 10 ** decimals;
  const roundMoney = (value: number) => Math.round(value * scale) / scale;
  return feeds.flatMap(feed => {
    if (feed.archived || feed.inventoryKind === 'feedMix' || !(feed.totalStock > 0)) return [];
    const name = feed.feedName || feed.itemName || feed.id;
    const purchaseCounts = new Map<string, number>();
    const returnedByPurchase = new Map<string, { quantity: number; amount: number }>();
    for (const returned of feed.supplierReturnHistory || []) {
      const prior = returnedByPurchase.get(returned.purchaseId) || { quantity: 0, amount: 0 };
      prior.quantity += returned.quantity;
      prior.amount += returned.amount;
      returnedByPurchase.set(returned.purchaseId, prior);
    }
    const purchases = (feed.stockInHistory || []).map((purchase, index) => ({
      purchase, index, purchaseDate: normalizeFarmDateKey(purchase.date, timeZone),
    })).sort((a, b) => (b.purchaseDate || '').localeCompare(a.purchaseDate || '') || b.index - a.index);
    for (const { purchase } of purchases) purchaseCounts.set(purchase.id, (purchaseCounts.get(purchase.id) || 0) + 1);
    let remaining = feed.totalStock;
    const allocations: (BulkReturnLine & { purchaseDate: string })[] = [];
    for (const { purchase, purchaseDate, index } of purchases) {
      if (remaining <= 0.000001) break;
      if (!purchase.id || !purchaseDate || purchaseDate > date || purchase.voided || purchase.source === 'treatmentMixProduction' ||
          !Number.isFinite(Number(purchase.price)) || !(Number(purchase.price) > 0) ||
          purchaseCounts.get(purchase.id) !== 1) continue;
      const expense = buildInventoryExpense({
        ...purchase, date: purchaseDate, itemId: feed.id, type: 'feed', itemName: name, sourceStockIndex: index,
      });
      const source = feed.financeEntries?.[financeSyncDocumentId(expense.reference)];
      if (!source || source.voided || source.reference !== expense.reference || !(Math.abs(source.amount - expense.amount) < 0.01)) continue;
      const prior = returnedByPurchase.get(purchase.id);
      const quantity = Math.min(remaining, purchase.quantity - (prior?.quantity || 0));
      const valueLeft = expense.amount - (prior?.amount || 0);
      const amount = roundMoney(Math.min(quantity * purchase.price, valueLeft));
      if (!Number.isFinite(quantity) || quantity <= 0.000001 || amount <= 0 || !Number.isSafeInteger(Math.round(amount * scale))) continue;
      allocations.push({ itemId: feed.id, purchaseId: purchase.id, quantity, amount, purchaseDate });
      remaining -= quantity;
    }
    if (!allocations.length) return [];
    return [{
      id: feed.id, name, unit: feed.unit || 'kg', stock: feed.totalStock,
      quantity: allocations.reduce((sum, line) => sum + line.quantity, 0),
      amount: roundMoney(allocations.reduce((sum, line) => sum + line.amount, 0)), allocations,
    }];
  }).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

const quantityFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 });
export const formatReturnQuantity = quantityFormatter.format;
