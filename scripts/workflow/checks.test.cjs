const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fixture } = require('./fixtures.cjs');
const { runCheck, childEnvironment } = require('./checks.cjs');
const state = require('./state.cjs');

test('targeted checks bound workers and keep every requested file and failure', async t => {
  const f = fixture(t);
  f.put('scripts/register-typescript.cjs', '');
  f.put('node_modules/typescript/index.js', '');
  const tests = Array.from({ length: 10 }, (_, i) => `src/${i}.test.cjs`);
  for (const file of tests) f.put(file, '');
  const runner = async (root, args) => {
    const workers = Math.min(3, Math.max(1, require('node:os').availableParallelism() - 1));
    assert.deepEqual(args, ['--require', path.join(root, 'scripts/register-typescript.cjs'),
      '--test', `--test-concurrency=${workers}`, ...tests]);
    return { exitCode: 1, output: 'failed sample' };
  };
  const result = await runCheck(f.root, 'targeted', { tests, runner });
  assert.equal(result.passed, false);
  assert.equal(result.output, 'failed sample');
});

test('reuse only an unchanged successful eligible check; changes and deletions invalidate it', async t => {
  const f = fixture(t); let calls = 0;
  const runner = async () => { calls++; return { exitCode: 0 }; };
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, false);
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, true);
  for (const [name, content] of [['scripts/workflow/new.cjs', '// untracked'], ['package-lock.json', '{"changed":true}'], ['scripts/run-tests.cjs', '// changed runner']]) {
    f.put(name, content);
    assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, false);
  }
  fs.unlinkSync(path.join(f.root, 'scripts/workflow/new.cjs'));
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, false);
  assert.equal(calls, 5);
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner, fresh: true })).reused, false);
});

test('failures, changed-during-run inputs, and interrupted checks never become reusable', async t => {
  const f = fixture(t);
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner: async () => ({ exitCode: 1 }) })).passed, false);
  assert.equal((await runCheck(f.root, 'workflow-tests', { runner: async () => { f.put('scripts/workflow/new.cjs', '// changed'); return { exitCode: 0 }; } })).passed, false);
  await assert.rejects(runCheck(f.root, 'workflow-tests', { runner: async () => { throw Error('interrupted'); } }), /interrupted/);
  assert.equal(state.readState(f.root, 'check-workflow-tests.json').passed, false);
  const fresh = await runCheck(f.root, 'workflow-tests', { runner: async () => ({ exitCode: 0 }) });
  assert.equal(fresh.reused, false);
});

test('mandatory checks always run; arbitrary commands and unsafe target files are rejected', async t => {
  const f = fixture(t); let calls = 0;
  f.put('scripts/check-android-release-integrity.js', '// check');
  for (let i = 0; i < 2; i++) assert.equal((await runCheck(f.root, 'android-integrity', { runner: async () => { calls++; return { exitCode: 0 }; } })).reused, false);
  assert.equal(calls, 2);
  await assert.rejects(runCheck(f.root, 'deploy'), /Unknown check/);
  await assert.rejects(runCheck(f.root, 'targeted', { tests: ['../evil.test.cjs'] }), /Unsafe/);
  await assert.rejects(runCheck(f.root, 'targeted', { tests: ['functions/live.emulator.test.cjs'] }), /Not a local/);
  assert.ok(childEnvironment().PATH.startsWith(path.dirname(process.execPath)));
});

test('state refuses corrupt records, symlinks and concurrent writes', async t => {
  const f = fixture(t);
  await state.locked(f.root, async () => { await assert.rejects(state.locked(f.root, async () => {}), /locked/); });
  state.writeState(f.root, 'example.json', { value: 1 });
  fs.writeFileSync(path.join(f.root, '.workflow-state/example.json'), '{broken');
  assert.throws(() => state.readState(f.root, 'example.json'));
  fs.unlinkSync(path.join(f.root, '.workflow-state/example.json'));
  fs.symlinkSync(path.join(f.root, 'package.json'), path.join(f.root, '.workflow-state/example.json'));
  assert.throws(() => state.readState(f.root, 'example.json'), /Symlink/);
  assert.throws(() => state.fileManifest(f.root, ['.env.local']), /Credential/);
});

test('environment changes and incomplete success records invalidate reuse', async t => {
  const f = fixture(t); const runner = async () => ({ exitCode: 0 });
  await runCheck(f.root, 'workflow-tests', { runner });
  const old = process.env.SHRIMPLY_WORKFLOW_CACHE_TEST;
  try {
    process.env.SHRIMPLY_WORKFLOW_CACHE_TEST = 'different-environment';
    assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, false);
    const record = state.readState(f.root, 'check-workflow-tests.json'); record.running = true;
    state.writeState(f.root, 'check-workflow-tests.json', record);
    assert.equal((await runCheck(f.root, 'workflow-tests', { runner })).reused, false);
  } finally { if (old === undefined) delete process.env.SHRIMPLY_WORKFLOW_CACHE_TEST; else process.env.SHRIMPLY_WORKFLOW_CACHE_TEST = old; }
});

test('an empty workflow test inventory cannot fall back to implicit full-repository discovery', async t => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.root, 'scripts/workflow/example.test.cjs'));
  await assert.rejects(runCheck(f.root, 'workflow-tests'), /No workflow tests found/);
});

test('chunked fingerprints match whole files across empty, partial and repeated reads', t => {
  const f = fixture(t);
  const binary = require('node:buffer').Buffer.alloc(2 * 256 * 1024 + 7, 0xff);
  binary[0] = 0;
  binary[binary.length - 1] = 1;
  const files = [['a.bin', binary], ['b.txt', 'short'], ['c.txt', '']];
  for (const [name, contents] of files) f.put(name, contents);
  const manifest = state.fileManifest(f.root, files.map(([name]) => name));
  assert.deepEqual(manifest.map(([name, , hash]) => [name, hash]),
    files.map(([name, contents]) => [name, state.digest(contents)]));
  assert.equal(state.fileDigest(path.join(f.root, 'a.bin')), state.digest(binary));
});
