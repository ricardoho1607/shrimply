const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('../../scripts/test-module.cjs');

const now = Date.parse('2026-06-10T12:00:00Z');
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
}
const recent = { toDate: () => new Date(now) };

for (const [type, key] of [['feed_low_stock', 'itemId'], ['asset_overdue', 'assetId']]) {
  function setup(rows, errors = []) {
    const reads = [], writes = [];
    const { NotificationService: service } = loadModule('app/services/notificationService.ts', {
      '../../config/firebase': {},
      'firebase/firestore': {
        collection: () => [],
        query: (base, ...filters) => base.concat(filters),
        where: (field, op, value) => ({ field, op, value }),
        getDocs: async filters => {
          const read = {};
          reads.push(read);
          if (errors.length) throw errors.shift();
          const matches = rows.filter(row => filters.every(({ field, op, value }) =>
            op === '==' && field.split('.').reduce((obj, part) => obj?.[part], row) === value));
          read.count = matches.length;
          return { docs: matches.map(row => ({ data: () => row })) };
        },
        addDoc: async (_, data) => writes.push(data),
        Timestamp: { now: () => recent },
      },
    }, { Date: FixedDate, console: { log() {}, error() {} } });
    const create = ids => key === 'itemId'
      ? service.createLowStockNotification('farm', 'Feed', 'feed', 1, 2, 'kg', 'target', ids)
      : service.createOverdueAssetNotification('farm', 'Pump', 'target', 'Alex', new Date(now), 2, ids);
    return { create, reads, writes };
  }

  const target = { companyId: 'farm', type, read: false, data: { [key]: 'target' }, timestamp: recent };
  const unrelated = { ...target, data: { [key]: 'other' } };
  test(type + ' reads only the matching unread alerts and checks every candidate until recent', async () => {
    const { create, reads, writes } = setup([
      ...Array(999).fill(unrelated), { ...target, timestamp: null }, target,
    ]);
    await create();
    assert.equal(writes.length, 0);
    assert.deepEqual(reads, [{ count: 2 }]);
  });

  test(type + ' ignores other companies, types, read alerts and the exact cutoff', async () => {
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 1);
    const { create, reads, writes } = setup([
      { ...target, companyId: 'other' }, { ...target, type: 'other' }, { ...target, read: true },
      { ...target, timestamp: { toDate: () => cutoff } },
    ]);
    await create();
    assert.equal(writes.length, 1);
    assert.deepEqual(reads, [{ count: 1 }]);
  });

  test(type + ' falls back to company, type and read filters on a missing index', async () => {
    const { create, reads, writes } = setup([unrelated, target, { ...target, read: true }], [
      { code: 'failed-precondition', message: 'The query requires an index.' },
    ]);
    await create();
    assert.deepEqual(reads, [{}, { count: 2 }]);
    assert.equal(writes.length, 0);
  });

  test(type + ' allows creation on a dropped connection without retrying', async () => {
    const { create, reads, writes } = setup([], [{ code: 'unavailable' }]);
    await create();
    assert.equal(reads.length, 1);
    assert.equal(writes.length, 1);
  });

  test(type + ' reuses and updates batch IDs without querying', async () => {
    const { create, reads, writes } = setup([]);
    const ids = new Set();
    await create(ids);
    await create(ids);
    assert.ok(ids.has('target'));
    assert.equal(reads.length, 0);
    assert.equal(writes.length, 1);
  });
}
