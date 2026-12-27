const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { availableParallelism } = require('node:os');
const { options } = require('../test-scheduler.cjs');
const state = require('./state.cjs');

function definitions(root) {
  const workflowTests = fs.readdirSync(path.join(root, 'scripts/workflow')).filter(n => n.endsWith('.test.cjs')).sort().map(n => `scripts/workflow/${n}`);
  if (fs.existsSync(path.join(root, 'scripts/test-scheduler.test.cjs'))) workflowTests.push('scripts/test-scheduler.test.cjs');
  return {
    'workflow-tests': { args: ['--test', ...workflowTests], reusable: true },
    'all-tests': { args: ['scripts/run-tests.cjs'], reusable: false },
    'android-integrity': { args: ['scripts/check-android-release-integrity.js'], reusable: false },
    'functions-syntax': { args: ['--check', 'functions/index.js'], reusable: false },
    'orson-domain': { args: ['scripts/sync-orson-domain.cjs', '--check'], reusable: false },
  };
}

function childEnvironment() {
  const env = { ...process.env, PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH || ''}` };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

function checkFingerprint(root, definition) {
  const directory = path.join(root, 'scripts/workflow');
  const names = fs.readdirSync(directory).filter(n => /\.cjs$/.test(n)).map(n => `scripts/workflow/${n}`);
  for (const name of ['scripts/run-tests.cjs', 'scripts/test-scheduler.cjs', 'scripts/test-scheduler.test.cjs', 'package.json', 'package-lock.json', '.nvmrc']) if (fs.existsSync(path.join(root, name))) names.push(name);
  return state.digest(JSON.stringify({
    version: state.VERSION, command: [process.execPath, ...definition.args], cwd: fs.realpathSync(root),
    node: process.version, binary: state.digest(fs.readFileSync(process.execPath)),
    // Only our standard-library-only workflow tests are reusable. Other checks always run.
    environment: Object.entries(process.env).sort(([a], [b]) => a.localeCompare(b)),
    inputs: state.fileManifest(root, names),
  }));
}

function execute(root, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root, env: childEnvironment(), shell: false, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { output = (output + chunk).slice(-6000); });
    let timer, interrupted = false;
    const forward = signal => { try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, signal); else child.kill(signal); } catch (error) { if (error.code !== 'ESRCH') throw error; } };
    const terminate = () => { interrupted = true; forward('SIGTERM'); timer ||= setTimeout(() => forward('SIGKILL'), 3000); timer.unref(); };
    const interrupt = terminate;
    process.on('SIGINT', interrupt); process.on('SIGTERM', terminate);
    const clean = () => { clearTimeout(timer); process.off('SIGINT', interrupt); process.off('SIGTERM', terminate); };
    child.once('error', error => { clean(); reject(error); });
    child.once('close', (code, signal) => { if (interrupted) forward('SIGKILL'); clean(); resolve({ exitCode: interrupted ? 1 : code ?? 1, signal, output }); });
  });
}

async function runCheck(root, id, { fresh = false, tests = [], runner = execute } = {}) {
  // Keep Node's spare core on small hosts and apply the full suite's worker ceiling.
  const { workers } = options([], availableParallelism() - 1);
  const definition = tests.length ? {
    args: ['--require', path.join(root, 'scripts/register-typescript.cjs'), '--test', `--test-concurrency=${workers}`, ...tests],
    reusable: false,
  } : definitions(root)[id];
  if (!definition) throw Error(`Unknown check: ${id}`);
  if (id === 'workflow-tests' && definition.args.length === 1) throw Error('No workflow tests found; refusing implicit repository-wide test discovery');
  for (const name of tests) {
    state.safePath(root, name);
    if (!/\.(?:test\.(?:cjs|mjs|js|ts))$/.test(name) || /(?:\.emulator\.|\.browser\.)/.test(name) || !fs.existsSync(path.join(root, name))) throw Error(`Not a local test file: ${name}`);
  }
  for (const arg of definition.args.filter(a => /\.(?:cjs|js)$/.test(a))) if (!fs.existsSync(path.resolve(root, arg))) throw Error(`Missing check input: ${arg}`);
  if (tests.length || id === 'all-tests') {
    try { require.resolve('typescript', { paths: [root] }); } catch { throw Error('Missing TypeScript dependency; install the existing project dependencies before checking'); }
  }
  return state.locked(root, async () => {
    const recordName = tests.length ? `check-targeted-${state.digest(JSON.stringify(tests)).slice(0, 16)}.json` : `check-${id}.json`;
    const fingerprint = definition.reusable ? checkFingerprint(root, definition) : null;
    const previous = state.readState(root, recordName);
    if (!fresh && definition.reusable && previous?.id === id && previous.passed === true && previous.running === false && previous.exitCode === 0 && !previous.signal && Number.isFinite(previous.durationMs) && previous.durationMs >= 0 && previous.fingerprint === fingerprint) {
      return { id, passed: true, reused: true, durationMs: 0, originalDurationMs: previous.durationMs };
    }
    // Invalidate old success before starting. Interruption must never leave reusable success.
    state.writeState(root, recordName, { id, passed: false, running: true, fingerprint, startedAt: new Date().toISOString() });
    const started = performance.now();
    const result = await runner(root, definition.args);
    const after = definition.reusable ? checkFingerprint(root, definition) : null;
    const passed = result.exitCode === 0 && !result.signal && fingerprint === after;
    const record = { id, passed, running: false, reused: false, exitCode: result.exitCode, signal: result.signal || null, fingerprint: after === fingerprint ? fingerprint : null, durationMs: Math.round(performance.now() - started), finishedAt: new Date().toISOString() };
    state.writeState(root, recordName, record);
    return { ...record, ...(passed ? {} : { output: result.output || '' }) };
  });
}

module.exports = { definitions, childEnvironment, checkFingerprint, execute, runCheck };
