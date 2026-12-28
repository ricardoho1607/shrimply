const assert = require('node:assert/strict');
const test = require('node:test');
const { loadCallback } = require('../../scripts/test-module.cjs');
const { filterEnterpriseRecordsForUser } = require('../../shared/enterpriseBlocks.ts');

const hook = 'features/pond-management/usePondManagementState.ts';
const infer = (accessiblePonds, cycles = [], bindings = {}) => loadCallback(hook, 'inferredFarmCycle', {
  accessiblePonds, cycles, t: { farmCycle: { currentCycle: 'Current' } }, ...bindings,
})();

test('latest group keeps first pond metadata and earliest stocking date without changing inputs', () => {
  const ponds = Object.freeze([
    { cycleId: 'a', cycleName: 'First', cycleStartedAt: '2026-01-03', docStart: '2026-01-01' },
    { cycleId: 'b', docStart: '2026-01-04' },
    { cycleId: 'a', docStart: '2026-01-02' },
    { cycleId: 'a', docStart: '2026-01-05' },
  ].map(Object.freeze));
  assert.deepEqual({ ...infer(ponds) }, {
    id: 'a', cycleName: 'First', status: 'active',
    plannedStartDate: '2026-01-03', stockingStartDate: '2026-01-02',
  });
  assert.equal(infer([ponds[0], { cycleId: 'b', docStart: '2026-01-03' }]).id, 'a');
});

test('large legacy group is stored once and does not leak into refreshed data', () => {
  let writes = 0;
  class CountingMap extends Map {
    set(key, value) { writes++; return super.set(key, value); }
  }
  const ponds = Object.freeze(Array.from({ length: 20000 }, (_, i) =>
    Object.freeze({ docStart: i === 19999 ? '2025-12-31' : '2026-01-01' })));
  const cycle = infer(ponds, [], { Map: CountingMap });
  assert.equal(cycle.id, 'legacy-active-cycle');
  assert.equal(cycle.cycleName, 'Current');
  assert.equal(cycle.stockingStartDate, '2025-12-31');
  assert.equal(writes, 1);
  assert.equal(infer([]), undefined);
  assert.equal(infer([{}]).stockingStartDate, undefined);
});

test('technician fallback uses only assigned ponds and stops when real cycles arrive', () => {
  const accessiblePonds = loadCallback(hook, 'accessiblePonds', {
    filterEnterpriseRecordsForUser, company: { businessSize: 'enterprise' },
    user: { role: 'technician', uid: 'tech' },
    enterpriseBlocks: { blocks: [{ id: 'mine', assignedTechnicianId: 'tech' }] },
    ponds: [
      { blockId: 'mine', cycleId: 'a', docStart: '2026-01-01' },
      { blockId: 'other', cycleId: 'b', docStart: '2026-02-01' },
    ],
  })();
  assert.equal(infer(accessiblePonds).id, 'a');
  const cycles = [{ id: 'a', status: 'active' }, { id: 'selected', status: 'planning' }];
  const inferredFarmCycle = infer(accessiblePonds, cycles);
  assert.equal(inferredFarmCycle, undefined);
  assert.equal(loadCallback(hook, 'activeFarmCycle', {
    inferredFarmCycle, openAccessibleFarmCycles: cycles, selectedDashboardCycleId: 'selected',
  })(), cycles[1]);
});
