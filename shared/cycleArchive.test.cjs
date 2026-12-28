const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCycleArchiveRows } = require('./cycleArchive.ts');

for (const [platform, convert] of [
  ['web', Number],
  ['mobile', value => Number.isFinite(value) ? value : 0],
]) {
  test(`${platform} archive matches per-cycle scans, including duplicate IDs and malformed biomass`, () => {
    const cycles = ['b', 'empty', 'a', 'b', 'invalid', 'infinite', ''].map((id, index) => ({ id, index }));
    const duplicate = { cycleId: 'b', totalHarvestedBiomass: 123.75 };
    const ponds = [
      duplicate, { cycleId: 'a', totalHarvestedBiomass: '12.5' }, duplicate,
      { cycleId: 'a' }, { cycleId: 'a', totalHarvestedBiomass: NaN },
      { cycleId: 'invalid', totalHarvestedBiomass: 'bad' },
      { cycleId: 'invalid', totalHarvestedBiomass: 3 },
      { cycleId: 'infinite', totalHarvestedBiomass: Infinity },
      { cycleId: '', totalHarvestedBiomass: -1 },
      { totalHarvestedBiomass: 99 }, { cycleId: 'other', totalHarvestedBiomass: 100 },
    ];
    const expected = cycles.map(cycle => {
      const matches = ponds.filter(pond => pond.cycleId === cycle.id);
      return {
        cycle,
        pondCount: matches.length,
        harvestedKg: matches.reduce((sum, pond) => sum + convert(pond.totalHarvestedBiomass || 0), 0),
      };
    });
    assert.deepEqual(buildCycleArchiveRows(cycles, ponds, convert), expected);
    assert.deepEqual(buildCycleArchiveRows([], ponds, convert), []);
  });
}

test('rebuilds totals after edits, reassignment and removal without changing prior rows', () => {
  const cycles = [{ id: 'a' }, { id: 'b' }];
  const ponds = [{ cycleId: 'a', totalHarvestedBiomass: 12 }];
  const read = () => buildCycleArchiveRows(cycles, ponds, Number).map(row => [row.pondCount, row.harvestedKg]);
  const initial = buildCycleArchiveRows(cycles, ponds, Number);
  ponds[0].totalHarvestedBiomass = 45;
  assert.deepEqual(read(), [[1, 45], [0, 0]]);
  ponds[0].cycleId = 'b';
  assert.deepEqual(read(), [[0, 0], [1, 45]]);
  ponds.pop();
  assert.deepEqual(read(), [[0, 0], [0, 0]]);
  assert.deepEqual(initial[0], { cycle: cycles[0], pondCount: 1, harvestedKg: 12 });
});

test('reads each pond cycle ID once regardless of duplicate cards', () => {
  const cycles = Array.from({ length: 100 }, (_, i) => ({ id: String(i % 50) }));
  let reads = 0;
  const ponds = Array.from({ length: 1000 }, (_, i) => ({
    get cycleId() { reads++; return String(i % 50); },
    totalHarvestedBiomass: 123.75,
  }));
  const rows = buildCycleArchiveRows(cycles, ponds, Number);
  assert.equal(reads, ponds.length);
  assert.equal(rows.length, cycles.length);
  assert.ok(rows.every(row => row.pondCount === 20 && row.harvestedKg === 2475));
});
