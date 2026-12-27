const fs = require('node:fs'), path = require('node:path');
const { availableParallelism, tmpdir } = require('node:os');
const { performance } = require('node:perf_hooks');
const { options, schedule } = require('./test-scheduler.cjs');
const root = path.resolve(__dirname, '..');
function discover(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (['node_modules', 'dist', 'build', 'out', '.next', '.git'].includes(entry.name)) return [];
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? discover(file) : /\.test\.(cjs|mjs|js)$/.test(entry.name) && !entry.name.includes('.emulator.') ? [file] : [];
  });
}
const groups = [
  { name: 'app/backend', cwd: root, files: ['app', 'shared', 'orson', 'functions', 'scripts'].flatMap(dir => discover(path.join(root, dir))).concat(path.join(__dirname, 'typescript-self-tests.cjs')) },
  { name: 'web', cwd: path.join(root, 'web'), files: ['src', 'scripts'].flatMap(dir => discover(path.join(root, 'web', dir))) },
];
async function main() {
  const started = performance.now();
  const config = options(process.argv.slice(2), availableParallelism());
  // Share compiled JavaScript between isolated workers, never test results.
  const cache = process.env.NODE_COMPILE_CACHE || process.env.NODE_DISABLE_COMPILE_CACHE
    ? null : fs.mkdtempSync(path.join(tmpdir(), 'shrimply-test-'));
  if (cache) process.env.NODE_COMPILE_CACHE = cache;
  try {
    const result = await schedule(groups, {
      ...config,
      preload: path.join(__dirname, 'register-typescript.cjs'),
      onResult: r => console.error(`[tests] ${r.name}: ${r.files} files, ${r.workers} workers, ${(r.durationMs / 1000).toFixed(2)}s, exit ${r.code}`),
    });
    process.exitCode = result.exitCode;
  } finally {
    if (cache) fs.rmSync(cache, { recursive: true, force: true });
  }
  console.error(`[tests] total ${(performance.now() - started) / 1000}s`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
