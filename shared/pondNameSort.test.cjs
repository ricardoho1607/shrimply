const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('../scripts/test-module.cjs');
const { groupEnterprisePonds } = require('./enterprisePondRows.ts');
const { createFarmStartupPreview } = require('./farmStartupPreview.ts');
const { getFarmStartupPreviewKey } = require('./farmCache.ts');

const names = ['Pond 10', 'Pond 02', '池塘 12', 'Á 8', 'Pond 2', '池塘 3', 'บ่อ 2', 'Z 1', 'Å 2'];
const ponds = Object.freeze(names.map((pondName, i) => Object.freeze({ id: String(i), pondName })));
const ids = rows => rows.map(row => row.id);
const ordered = (rows, locale) =>
  [...rows].sort((a, b) => a.pondName.localeCompare(b.pondName, locale, { numeric: true }));

test('each operation uses the current default locale once across sections and keeps numeric ties stable', t => {
  const Original = Intl.Collator;
  let locale = 'en';
  const collator = t.mock.method(Intl, 'Collator', function (requested, options) {
    assert.equal(requested, undefined);
    return new Original(locale, options);
  });
  const blocks = [{ id: 'a' }, { id: 'b' }];
  const records = blocks.flatMap(block => ponds.map(p => ({ ...p, blockId: block.id })));
  groupEnterprisePonds(ponds.slice(0, 1), [], []);
  createFarmStartupPreview('u', 'c', [], 1);
  assert.equal(collator.mock.callCount(), 0);
  let operations = 0;
  for (locale of ['en', 'sv']) {
    const expected = ids(ordered(ponds, locale));
    const sections = groupEnterprisePonds(records, blocks, []);
    assert.equal(collator.mock.callCount(), ++operations);
    assert.deepEqual(sections.map(s => [s.block.id, ids(s.visiblePonds)]), [['a', expected], ['b', expected]]);
    assert.deepEqual(ids(createFarmStartupPreview('u', 'c', ponds, 1).ponds), expected);
    assert.equal(collator.mock.callCount(), ++operations);
  }
});

test('both sorts retain localeCompare ordering without Intl.Collator', t => {
  const expected = ids(ordered(ponds));
  t.mock.property(Intl, 'Collator', undefined);
  assert.deepEqual(ids(groupEnterprisePonds(ponds, [], [])[0].visiblePonds), expected);
  assert.deepEqual(ids(createFarmStartupPreview('u', 'c', ponds, 1).ponds), expected);
});

test('large farm keeps every row and writes the same filtered 12-row offline preview', async () => {
  const records = Object.freeze(Array.from({ length: 10000 }, (_, i) => Object.freeze({
    id: String(i), pondName: i % 19 ? names[i % names.length] + ' ' + (10000 - i) : '  ',
    cycleStatus: i % 13 ? 'active' : 'ended', pondArea: 100,
  })));
  const sorted = ordered(records);
  assert.deepEqual(ids(groupEnterprisePonds(records, [], [])[0].visiblePonds), ids(sorted));
  const writes = new Map();
  const cache = loadModule('app/services/farmCache.ts', {
    '../store/pondStore': {},
    './protectedStorage': { async writeProtectedItem(_user, key, raw) { writes.set(key, raw); } },
  }, { __DEV__: false });
  cache.scheduleFarmCachePersist('u', 'c', {
    ponds: records, physicalPonds: [], cycles: [], harvestRecords: [],
  }, 123);
  await cache.flushFarmCachePersist('u', 'c');
  const saved = JSON.parse(writes.get(getFarmStartupPreviewKey('u', 'c')));
  const active = sorted.filter(p => p.cycleStatus !== 'ended');
  assert.equal(saved.activePondCount, active.length);
  assert.deepEqual(saved.ponds, active.filter(p => p.pondName.trim()).slice(0, 12)
    .map(p => ({ id: p.id, name: p.pondName, area: p.pondArea })));
});
