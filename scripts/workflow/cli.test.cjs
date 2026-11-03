const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture } = require('./fixtures.cjs');
const { main, flags } = require('./cli.cjs');
test('CLI defaults to help, preflights locally, and never accepts deployment commands', async t => {
  const f = fixture(t);
  assert.match((await main(f.root, [])).safety, /No commits, pushes, deployments/);
  assert.equal((await main(f.root, ['doctor'])).nodeExecutable, process.execPath);
  await assert.rejects(main(f.root, ['deploy']), /Unknown workflow/);
  await assert.rejects(main(f.root, ['release', 'record', 'vercel']), /--evidence/);
  assert.throws(() => flags(['check', '--command', 'deploy']), /Unknown option/);
  assert.throws(() => flags(['release', '--base']), /Missing value/);
  assert.deepEqual(flags(['check', '--tests', 'a.test.cjs', 'b.test.ts', '--fresh']).tests, ['a.test.cjs', 'b.test.ts']);
});
