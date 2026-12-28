const assert = require('node:assert/strict');
const test = require('node:test');
const { loadCallback } = require('../../scripts/test-module.cjs');

function fixture(cycles, accessiblePonds = [], availableEnterpriseBlocks = [], role = 'technician', enterprise = true) {
  const user = { role };
  const read = loadCallback('features/pond-management/usePondManagementState.ts', 'accessibleFarmCycles', {
    cycles, accessiblePonds, availableEnterpriseBlocks, user, isEnterpriseFarm: enterprise,
  });
  return { read, user };
}

test('only enterprise technicians filter cycles, and blockIds can override a denied blockId', () => {
  const cycles = [
    { id: 'mixed', blockIds: ['b', 'a'], blockId: 'b' },
    { id: 'legacy', blockIds: ['b'], blockId: 'a' },
    { id: 'denied', blockId: 'b' },
    { id: 'fallback', blockIds: ['b'] },
    { id: 'hidden' },
  ];
  const ponds = [{ cycleId: 'denied' }, { cycleId: 'fallback' }];
  const { read, user } = fixture(cycles, ponds, [{ id: 'a' }]);
  assert.deepEqual(read(), [cycles[0], cycles[1], cycles[3]]);
  for (const role of ['owner', 'manager', undefined]) {
    user.role = role;
    assert.equal(read(), cycles);
  }
  assert.equal(fixture(cycles, [], [], 'technician', false).read(), cycles);
});

test('refresh replaces pond and block access without retaining old IDs', () => {
  const cycles = [{ id: 'old' }, { id: 'new' }, { blockId: 'a' }, { blockId: 'b' }];
  const ponds = [{ cycleId: 'old' }];
  const blocks = [{ id: 'a' }];
  const { read } = fixture(cycles, ponds, blocks);
  assert.deepEqual(read(), [cycles[0], cycles[2]]);
  ponds.splice(0, 1, { cycleId: 'new' });
  blocks.splice(0, 1, { id: 'b' });
  assert.deepEqual(read(), [cycles[1], cycles[3]]);
  ponds.length = blocks.length = 0;
  assert.deepEqual(read(), []);
});

test('fallback preserves missing, empty and duplicate IDs and strict equality', () => {
  const cycles = [{ id: 'absent' }, {}, { id: '' }, { id: 'x' }, { id: 'x' }, { id: NaN }];
  const ponds = [{}, { cycleId: '' }, { cycleId: 'x' }, { cycleId: 'x' }, { cycleId: NaN }];
  assert.deepEqual(fixture(cycles, ponds).read(), cycles.slice(1, 5));
});

test('seeded permission snapshots match the original scan in order and identity', () => {
  let seed = 42;
  const pick = values => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 2 ** 32 * values.length)];
  };
  const id = () => pick([undefined, null, '', 'a', 'b', 'c', 'd', NaN]);
  const cycles = [], ponds = [], blocks = [];
  const { read } = fixture(cycles, ponds, blocks);
  for (let round = 0; round < 500; round++) {
    cycles.length = ponds.length = blocks.length = 0;
    for (let i = round % 23; i > 0; i--) cycles.push({
      id: id(), blockId: pick([undefined, id()]), blockIds: pick([undefined, [], [id(), id()]]),
    });
    for (let i = round % 11; i > 0; i--) ponds.push({ cycleId: id() });
    for (let i = round % 4; i > 0; i--) blocks.push({ id: id() });
    const assigned = new Set(blocks.map(block => block.id));
    const expected = cycles.filter(cycle =>
      cycle.blockIds?.some(blockId => assigned.has(blockId)) ||
      (cycle.blockId && assigned.has(cycle.blockId)) ||
      (!cycle.blockId && ponds.some(pond => pond.cycleId === cycle.id)));
    const actual = read();
    assert.equal(actual.length, expected.length);
    expected.forEach((cycle, index) => assert.equal(actual[index], cycle));
  }
});
