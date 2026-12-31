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

test('freshness detects incoming fixes and preserves unfinished work and local commits', async t => {
  const f = fixture(t);
  f.git('branch', 'v4.6');
  f.git('remote', 'add', 'origin', f.root);
  const check = () => main(f.root, ['freshness']);
  const base = f.git('rev-parse', 'HEAD');
  assert.equal((await check()).state, 'equal');
  f.git('commit', '--allow-empty', '-m', 'inventory fix');
  const fix = f.git('rev-parse', 'HEAD');
  assert.equal((await check()).state, 'ahead');
  f.git('branch', '-f', 'v4.6', fix);
  f.git('switch', '-c', 'old-task', base);
  f.put('web/page.js', 'unfinished');
  f.put('draft', 'untracked');
  const status = f.git('status', '--porcelain');
  const result = await check();
  assert.deepEqual([result.state, result.head, result.upstream, result.behind, result.dirty],
    ['behind', base, fix, 1, true]);
  assert.equal(f.git('status', '--porcelain'), status);
  assert.equal(f.git('rev-parse', 'HEAD'), base);
  f.git('commit', '--allow-empty', '-m', 'local work');
  const local = f.git('rev-parse', 'HEAD');
  assert.equal((await check()).state, 'diverged');
  assert.equal(f.git('rev-parse', 'HEAD'), local);
  assert.equal(f.git('status', '--porcelain'), status);
  f.git('branch', '-D', 'v4.6');
  await assert.rejects(check(), /Latest source unverified/);
});
