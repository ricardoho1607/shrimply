const assert = require('node:assert/strict');
const test = require('node:test');
const { countLinkedCompanyUsers, getCompanyPondCounts } = require('./companyCounts.ts');

test('a new active cycle supersedes an ended cycle and an idle physical pond with the same name', () => {
  const docs = (...rows) => rows.map(row => ({ data: () => row }));
  const cycles = docs({ pondName: ' A ', cycleStatus: 'ended' }, { pondName: 'a' });
  const ponds = docs({ pondName: 'A', status: 'idle' }, { pondName: 'B', status: 'idle' });
  assert.deepEqual(getCompanyPondCounts(cycles, ponds), { pondCount: 2, activePondCount: 1, inactivePondCount: 1 });
});

test('admin counts combine owner, team and linked accounts without double counting', () => {
  const company = { ownerId: 'one', teamMembers: ['one', 'two'] };
  const users = new Map([['two', { companyId: 'a' }], ['three', { companyId: 'a' }], ['four', { companyId: 'b' }]]);
  assert.equal(countLinkedCompanyUsers('a', company, users), 3);
});
