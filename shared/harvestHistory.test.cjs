const assert = require('node:assert/strict');
const test = require('node:test');
const { loadCallback } = require('../scripts/test-module.cjs');
const { isHistoricalHarvestRecord, harvestRecordMatchesCycle } = require('./harvestCycleScope.ts');

const screen = 'app/(tabs)/harvest.tsx';
const openCycleIds = new Set(['open']);
const record = (id, ...ids) => ({ id, ponds: ids.map(pondId => ({ pondId })) });

function visible(accessibleHarvestRecords, activePonds, options = {}) {
  return loadCallback(screen, 'visibleHarvestRecords', {
    accessibleHarvestRecords, activePonds, openCycleIds, isHistoricalHarvestRecord,
    harvestRecordMatchesCycle, harvestFilter: 'history', historyCycleId: 'all',
    selectedCycleId: 'open', selectedCyclePondIds: new Set(['active']), ...options,
  });
}

test('All History checks only accessible ponds and updates when a pond ends', () => {
  const harvestRecords = [record('mixed', 'old', 'active'), record('legacy', 'old'),
    record('unknown', 'missing'), record('missing'), record('no ID', undefined)];
  function history(ids, activePonds) {
    const accessibleHarvestRecords = loadCallback(screen, 'accessibleHarvestRecords', {
      harvestRecords, accessiblePondIds: new Set(ids),
    })();
    return visible(accessibleHarvestRecords, activePonds)().map(r => r.id);
  }
  assert.deepEqual(history(['old', 'active'], [{ id: 'active' }]), ['legacy']);
  assert.deepEqual(history(['old'], []), ['mixed', 'legacy']);
  assert.deepEqual(history(['old', 'active'], []), ['mixed', 'legacy']);
  assert.deepEqual(history([], []), []);
});

test('All History excludes open cycles on either the record or any pond', () => {
  const closed = { ...record('closed', 'old'), cycleId: 'closed' };
  const mixed = { id: 'mixed', cycleId: 'closed', ponds: [
    { pondId: 'old', cycleId: 'closed' }, { pondId: 'other', cycleId: 'open' },
  ] };
  assert.deepEqual(visible([mixed, closed, { ...record('open', 'old'), cycleId: 'open' }], [])(), [closed]);
});

test('current and specific cycle views skip the All History index', () => {
  const records = [record('legacy', 'active'), { ...record('current', 'old'), cycleId: 'open' },
    { id: 'closed', ponds: [{ pondId: 'active', cycleId: 'closed' }] }];
  const active = [{ get id() { throw Error('Unexpected active pond lookup'); } }];
  assert.deepEqual(visible(records, active, { harvestFilter: 'current' })(), records);
  assert.deepEqual(visible(records, active, { historyCycleId: 'closed' })(), [records[2]]);
});

test('All History matches the nested scan for randomized cycles and pond IDs', () => {
  let seed = 417;
  const pick = values => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 2 ** 32 * values.length)];
  };
  const pondId = () => pick(['a', 'b', 'c', 'd', '', undefined]);
  const cycleId = () => pick(['open', 'closed', undefined, null]);
  const activePonds = [];
  const records = [];
  const filter = visible(records, activePonds);
  for (let i = 0; i < 200; i++) {
    activePonds.length = records.length = 0;
    for (let n = pick([0, 1, 2, 4]); n > 0; n--) activePonds.push({ id: pondId() });
    for (let id = 0; id < 20; id++) {
      const ponds = Array.from({ length: pick([1, 2, 3]) }, () => ({ pondId: pondId(), cycleId: cycleId() }));
      records.push({ id, cycleId: cycleId(), ponds });
    }
    const expected = records.filter(r => isHistoricalHarvestRecord(r, openCycleIds)
      && !r.ponds.some(p => activePonds.some(a => a.id === p.pondId)));
    assert.deepEqual(filter(), expected, 'fixture ' + i);
  }
});
