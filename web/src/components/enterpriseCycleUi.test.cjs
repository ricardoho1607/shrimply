const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const dashboard = fs.readFileSync(path.join(__dirname, 'EnterpriseCycleDashboard.tsx'), 'utf8');
const styles = fs.readFileSync(path.join(__dirname, 'EnterpriseDashboard.module.css'), 'utf8');
const cycleCopy = fs.readFileSync(path.join(__dirname, '../../../shared/cycleFeatureTranslations.ts'), 'utf8');

test('modal header cannot shrink over the cycle-start question', () => {
  assert.match(dashboard, /<fieldset className=\{styles\.cycleModeSelector\}>[\s\S]*?<legend>\{copy\.cycleStartQuestion\}<\/legend>/);
  assert.match(styles, /\.modalHeader\s*\{[^}]*flex-shrink:\s*0;/s);
});

test('mid-cycle population and feed labels do not say optional', () => {
  const enterpriseCopy = cycleCopy.match(/const enterpriseCycleErrors = \{([\s\S]*?)\n\} as const;/)?.[1] || '';
  const populationLabels = [...enterpriseCopy.matchAll(/currentPopulation:\s*'([^']*)'/g)].map((match) => match[1]);
  const feedLabels = [...enterpriseCopy.matchAll(/feedUsedSoFar:\s*'([^']*)'/g)].map((match) => match[1]);

  assert.equal(populationLabels.length, 5);
  assert.equal(feedLabels.length, 5);
  [...populationLabels, ...feedLabels].forEach((label) => {
    assert.doesNotMatch(label, /optional|opsional|ไม่บังคับ|tùy chọn|可选/i);
  });
});

test('enterprise owners can assign unallocated ponds to a block', () => {
  const assignmentFlow = dashboard.match(/const savePondAssignment = async[\s\S]*?\n  const closeCycle/)?.[0] || '';

  assert.match(dashboard, /t\.enterprise\.assignPond/);
  assert.match(dashboard, /unassignedPondOptions/);
  assert.match(dashboard, /new Set\(sortedBlocks\.map\(\(block\) => block\.id\)\)/);
  assert.match(dashboard, /!pond\.blockId \|\| !assignedBlockIds\.has\(pond\.blockId\)/);
  assert.match(assignmentFlow, /companies', company\.id, 'physicalPonds'/);
  assert.match(assignmentFlow, /companies', company\.id, 'ponds'/);
  assert.match(assignmentFlow, /blockId: block\.id/);
  assert.match(assignmentFlow, /batch\.commit\(\)/);
});

test('pond rows retain missing links and split shared cycles by block', () => {
  const { groupEnterprisePonds } = require('../../../shared/enterprisePondRows.ts');
  const ponds = [
    { pondName: 'A10', blockId: 'a', cycleId: '1' },
    { pondName: 'B1', blockId: 'b', cycleId: '1' },
    { pondName: 'A2', blockId: 'a', cycleId: '1' },
    { pondName: 'A3', blockId: 'a' },
    { pondName: 'C1', blockId: 'deleted', cycleId: 'old' },
  ];
  const rows = groupEnterprisePonds(ponds, [{ id: 'a' }, { id: 'b' }], [{ id: '1' }]);
  assert.deepEqual(rows.map(row => [row.block?.id, row.cycle?.id, row.visiblePonds.map(p => p.pondName)]), [
    ['a', '1', ['A2', 'A10']], ['a', undefined, ['A3']], ['b', '1', ['B1']], [undefined, undefined, ['C1']],
  ]);
});

test('unassigned options keep the earliest physical match and update the first option only', () => {
  const { loadCallback } = require('../../../scripts/test-module.cjs');
  const { createPondNameComparator } = require('../../../shared/pondNameSort.ts');
  const physicalPonds = [
    { id: 'assigned', blockId: 'known', pondName: 'Hidden' },
    { id: 'a', pondName: 'Pond 10', activePondId: 'old' },
    { id: 'a', pondName: 'Pond 11', activePondId: 'current' },
    { id: 'b', pondName: 'Pond 2', activePondId: 'current', blockId: 'deleted' },
    { id: 'c', pondName: 'Pond 3', activePondId: 'later' },
  ];
  const activePonds = [
    { id: 'current', physicalPondId: 'b', previousCyclePondId: 'c' },
    { id: 'later', physicalPondId: 'b', previousCyclePondId: 'c' },
    { id: 'first', pondName: 'Pond 1', physicalPondId: 'c', previousCyclePondId: 'assigned' },
    { id: 'last', pondName: 'Replacement', physicalPondId: 'assigned' },
    { id: 'missing', pondName: 'Pond 4', physicalPondId: 'gone' },
    { id: 'loose', pondName: 'Pond 5' },
    { id: 'excluded', blockId: 'known', physicalPondId: 'a' },
  ];
  const options = loadCallback('web/src/components/EnterpriseCycleDashboard.tsx', 'unassignedPondOptions', {
    physicalPonds, activePonds, assignedBlockIds: new Set(['known']), createPondNameComparator,
  });
  assert.deepEqual(Array.from(options(), o => [o.key, o.pondName, o.physicalPondId, o.pondId]), [
    ['pond:first', 'Pond 1', 'assigned', 'last'],
    ['physical:b', 'Pond 2', 'b', 'later'],
    ['physical:c', 'Pond 3', 'c', 'later'],
    ['pond:missing', 'Pond 4', undefined, 'missing'],
    ['pond:loose', 'Pond 5', undefined, 'loose'],
    ['physical:a', 'Pond 10', 'a', 'current'],
    ['physical:a', 'Pond 11', 'a', 'current'],
  ]);

  activePonds.splice(0, activePonds.length - 1);
  assert.deepEqual(Array.from(options(), o => o.pondName), ['Pond 2', 'Pond 3', 'Pond 10', 'Pond 11']);
  physicalPonds.forEach(pond => { pond.blockId = 'known'; });
  assert.equal(options().length, 0);
});
