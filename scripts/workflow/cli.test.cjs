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

test('doctor distinguishes a fresh worktree from one ready for TypeScript checks', async t => {
  const f = fixture(t);
  f.put('app.config.js', 'throw Error("never execute app configuration")');
  const clean = await main(f.root, ['doctor']);
  assert.equal(clean.checkout.head, f.git('rev-parse', 'HEAD'));
  assert.equal(clean.checkout.expoConfig, 'app.config.js');
  assert.equal(clean.checkout.typescript, false);
  assert.deepEqual(clean.checkout.dependencyLinks, []);
  f.put('node_modules/typescript/index.js', '');
  require('node:fs').symlinkSync('../node_modules', require('node:path').join(f.root, 'functions/node_modules'), 'dir');
  const ready = await main(f.root, ['doctor']);
  assert.equal(ready.checkout.typescript, true);
  assert.deepEqual(ready.checkout.dependencyLinks, ['functions/node_modules']);
});

test('agent input reference exposes worker and progress limits without running a worker', async () => {
  const inputs = await main('/unused', ['agent-inputs']);
  assert.match(inputs.steps, /unique.*step/);
  assert.match(inputs.risk, /production_only/);
  assert.match(inputs.validate, /coordinator/);
  assert.match(inputs.heading, /1 to 50/);
});
