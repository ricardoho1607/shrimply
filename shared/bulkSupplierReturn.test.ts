import assert from 'node:assert/strict';
import test from 'node:test';
import { bulkReturnOptions, type BulkReturnFeed } from './bulkSupplierReturn';
import { buildInventoryExpense, financeSourceEntry, financeSyncDocumentId } from './financeSync';

function feed(input: Partial<BulkReturnFeed> = {}): BulkReturnFeed {
  const item: BulkReturnFeed = {
    id: 'finisher', feedName: 'Finisher', unit: 'kg', totalStock: 30,
    stockInHistory: [
      { id: 'earlier', date: '2026-11-01', quantity: 50, price: 2 },
      { id: 'latest', date: '2026-11-11', quantity: 20, price: 3 },
    ],
    ...input,
  };
  item.financeEntries = Object.fromEntries(item.stockInHistory.map((purchase, sourceStockIndex) => {
    const expense = buildInventoryExpense({
      ...purchase, date: String(purchase.date), type: 'feed', itemId: item.id, itemName: item.feedName!, sourceStockIndex,
    });
    return [financeSyncDocumentId(expense.reference), financeSourceEntry(expense)];
  }));
  return item;
}

test('bulk selection uses newest linked purchases and subtracts earlier supplier returns', () => {
  const item = feed({ supplierReturnHistory: [{
    id: 'return-1', purchaseId: 'latest', quantity: 5, amount: 15, date: '2026-11-12', inventoryCost: 12,
    appliedAmount: 15, refundAmount: 0, notes: '', createdBy: 'owner',
  }] });
  const [row] = bulkReturnOptions([item], '2026-11-21', 2);
  assert.equal(row.quantity, 30);
  assert.equal(row.amount, 75);
  assert.deepEqual(row.allocations.map(line => [line.purchaseId, line.quantity, line.amount]), [['latest', 15, 45], ['earlier', 15, 30]]);
});

test('eligible rows show the actual returnable balance and omit non-purchased and unlinked stock', () => {
  const small = feed({ id: 'limited', totalStock: 100 });
  const [row] = bulkReturnOptions([
    small, { ...feed(), id: 'unlinked', financeEntries: {} }, feed({ id: 'mix', inventoryKind: 'feedMix' }),
    feed({ id: 'archived', archived: true }), feed({ id: 'empty', totalStock: 0 }),
  ], '2026-11-09', 2);
  assert.equal(row.id, small.id);
  assert.equal(row.stock, 100);
  assert.equal(row.quantity, 50);
  assert.equal(row.amount, 100);
  assert.equal(row.allocations.length, 1);
});
