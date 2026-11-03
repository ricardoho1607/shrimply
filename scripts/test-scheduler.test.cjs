const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const path = require('node:path');
const { fixture } = require('./workflow/fixtures.cjs');
const { options, schedule } = require('./test-scheduler.cjs');

test('parallel groups preserve files, preload and cwd and share the total worker budget', async () => {
  let allocated = 0, peak = 0;
  const seen = [];
  const groups = [{ name: 'app', cwd: '/app', files: ['a.test.cjs', 'b.test.cjs'] }, { name: 'web', cwd: '/web', files: ['c.test.cjs'] }];
  const result = await schedule(groups, { workers: 4, preload: '/preload.cjs', spawnChild: (exe, args, opts) => {
    const child = new EventEmitter(), workers = Number(args.find(a => a.startsWith('--test-concurrency=')).split('=')[1]);
    allocated += workers; peak = Math.max(peak, allocated); seen.push({ exe, args, cwd: opts.cwd });
    setTimeout(() => { allocated -= workers; child.emit('close', opts.cwd === '/app' ? 1 : 0); }, 10);
    return child;
  } });
  assert.equal(peak, 4); assert.equal(result.exitCode, 1); assert.equal(seen.length, 2);
  assert.deepEqual(seen.flatMap(x => x.args.filter(a => /^[abc]\.test/.test(a))).sort(), groups.flatMap(x => x.files).sort());
  assert.ok(seen.every(x => x.exe === process.execPath && x.args[1] === '/preload.cjs'));
  assert.deepEqual(seen.map(x => x.cwd), ['/app', '/web']);
});

test('serial mode and a one-worker budget keep all groups sequential', async () => {
  for (const config of [{ serial: true, workers: 4 }, { workers: 1 }]) {
    let active = 0, peak = 0;
    const result = await schedule([{ name: 'a', files: [], cwd: '/a' }, { name: 'b', files: [], cwd: '/b' }], { ...config, preload: '/preload', spawnChild: () => {
      const child = new EventEmitter(); active++; peak = Math.max(peak, active);
      setTimeout(() => { active--; child.emit('close', 0); }, 1); return child;
    } });
    assert.equal(result.exitCode, 0); assert.equal(peak, 1); assert.equal(result.results.length, 2);
  }
  assert.throws(() => options(['--workers=0'], 8), /between/);
  assert.throws(() => options(['--workers=no'], 8), /Unknown/);
  assert.deepEqual(options(['--serial', '--workers=3'], 8), { serial: true, workers: 3 });
  assert.deepEqual(options([], 8), { serial: true, workers: 4 });
  assert.deepEqual(options(['--parallel'], 8), { serial: false, workers: 4 });
});

test('signals stop and reap the child process group', { skip: process.platform === 'win32' }, async t => {
  const f = fixture(t); f.put('preload.cjs', '');
  f.put('slow.test.cjs', "require('node:test')('wait', async () => { await new Promise(resolve => setTimeout(resolve, 60000)); });");
  let childPid;
  const timer = setTimeout(() => process.emit('SIGTERM'), 300);
  try {
    const result = await schedule([{ name: 'slow', cwd: f.root, files: [path.join(f.root, 'slow.test.cjs')] }], { workers: 1, preload: path.join(f.root, 'preload.cjs'), spawnChild: (exe, args, opts) => { const child = require('node:child_process').spawn(exe, args, { ...opts, stdio: 'ignore' }); childPid = child.pid; return child; } });
    assert.equal(result.exitCode, 1);
    assert.throws(() => process.kill(childPid, 0), { code: 'ESRCH' });
  } finally { clearTimeout(timer); }
});
