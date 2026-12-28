const assert = require('node:assert/strict');
const test = require('node:test');
const {
  compareByPondName, groupPondsByCycle, pondNameOrderKey, sortedPondIndices,
} = require('../../features/pond-management/PondManagementModel.ts');

const active = pond => pond.cycleStatus !== 'ended';

function check(ponds, order = sortedPondIndices(pondNameOrderKey(ponds))) {
  const { activePonds, endedPonds } = groupPondsByCycle(ponds, order, active);
  for (const [rows, status] of [[activePonds, true], [endedPonds, false]]) {
    const expected = ponds.filter(pond => active(pond) === status).sort(compareByPondName);
    assert.equal(rows.length, expected.length);
    rows.forEach((pond, i) => assert.equal(pond, expected[i]));
  }
}

test('reused positions read current records after updates, access changes and cycle transitions', () => {
  const ponds = ['P10', 'P 2', 'p2', 'P02', 'P2', 'P2'].map((pondName, i) =>
    ({ id: i % 2, pondName, company: 'A', cycleStatus: i % 3 ? undefined : 'ended' }));
  const key = pondNameOrderKey(ponds);
  const order = Object.freeze(sortedPondIndices(key));
  check(ponds, order);
  const changed = ponds.map((pond, i) => ({
    ...pond, company: 'B', feed: i, water: i, cycleStatus: active(pond) ? 'ended' : 'active',
  }));
  [changed[4], changed[5]] = [changed[5], changed[4]];
  assert.equal(pondNameOrderKey(changed), key);
  check(changed, order);
  check(changed);
  check(ponds, order);
});

test('renames, input order and membership changes invalidate the name sequence', () => {
  const original = ['A|B', 'C', 'P10', 'P2'].map(pondName => ({ pondName }));
  for (const rows of [
    [], original.slice(1), [...original].reverse(), [...original, original[0]],
    [{ pondName: 'A' }, { pondName: 'B|C' }, ...original.slice(2)],
    [...original.slice(0, 3), { pondName: 'P20' }],
  ]) {
    assert.notEqual(pondNameOrderKey(rows), pondNameOrderKey(original));
    check(rows);
  }
});

test('small and large groups match independent stable sorts on cold and repeated updates', () => {
  for (const size of [1, 10, 20000]) {
    const sorted = Array.from({ length: size }, (_, i) => ({
      pondName: 'Pond ' + Math.floor(i / 3), cycleStatus: i % 5 ? 'active' : 'ended',
    }));
    for (const ponds of [sorted, sorted.map((_, i) => sorted[(i * 7919) % size])]) {
      const order = sortedPondIndices(pondNameOrderKey(ponds));
      check(ponds, order);
      const updated = ponds.slice();
      updated[0] = { ...updated[0], feed: 42 };
      check(updated, order);
    }
  }
});
