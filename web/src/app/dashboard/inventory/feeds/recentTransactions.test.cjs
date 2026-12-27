const assert = require('node:assert/strict');
const test = require('node:test');
require('../../../../../../scripts/register-typescript.cjs');
const { recentTransactions } = require('./recentTransactions.ts');

test('only the final ten active and ten voided dates are formatted', () => {
  const feeds = Array.from({ length: 40 }, (_, i) => ({
    itemName: 'Feed ' + i,
    usageHistory: Array.from({ length: 250 }, (_, j) => ({
      id: i + '-' + j, quantity: j, date: { seconds: 1700000000 + j * 86400 },
      createdAt: { seconds: 1700000000 + j * 86400 + i },
    })),
  }));
  const stockInHistory = feeds[0].usageHistory.map(row => ({ ...row, voided: true }));
  const formatted = [];
  const { activeRecentTransactions: active, voidedRecentTransactions: audit } =
    recentTransactions(feeds, [{ itemName: 'Mineral', stockInHistory }], date => {
      formatted.push(date);
      return String(date.seconds);
    });
  assert.equal(formatted.length, 20);
  assert.deepEqual(active.map(row => row.id), Array.from({ length: 10 }, (_, i) => (39 - i) + '-249'));
  assert.deepEqual(audit.map(row => row.id), Array.from({ length: 10 }, (_, i) => '0-' + (249 - i)));
  assert.equal(active[0].date, String(1700000000 + 249 * 86400));
  assert.ok(audit.every(row => row.voided && row.itemType === 'additive'));
});

test('equal times preserve feed, stock, usage and additive order across the cutoff', () => {
  const row = id => ({ id, date: '2026-01-02', createdAt: { seconds: 10 }, quantity: 2 });
  const feed = { itemName: 'Feed', stockInHistory: [row('stock')], usageHistory: [row('usage')] };
  const additive = { itemName: 'Salt', stockInHistory: Array.from({ length: 12 }, (_, i) => row(i)) };
  const result = recentTransactions([feed], [additive], String);
  assert.deepEqual(result.activeRecentTransactions.map(tx => tx.id), ['stock', 'usage', 0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(result.voidedRecentTransactions, []);
});

test('creation time takes priority, then stored date, then zero', () => {
  const usageHistory = [
    { id: 'unknown', date: 'invalid' },
    { id: 'calendar', date: '2026-01-02', createdAt: 'invalid' },
    { id: 'created', date: '2025-01-02', createdAt: new Date('2026-01-03') },
    { id: 'epoch', date: '2026-01-04', createdAt: 0 },
  ];
  const { activeRecentTransactions } = recentTransactions([{ itemName: 'A', usageHistory }], [], String);
  assert.deepEqual(activeRecentTransactions.map(tx => [tx.id, tx.date, tx.createdAt]), [
    ['created', '2025-01-02', Date.parse('2026-01-03')],
    ['calendar', '2026-01-02', Date.parse('2026-01-02')],
    ['unknown', 'invalid', 0],
    ['epoch', '2026-01-04', 0],
  ]);
});
