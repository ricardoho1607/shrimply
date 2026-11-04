// Shared by local and hosted builds. Any failed command stops before deployment.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const expected = fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim().replace(/^v/, '');
if (process.versions.node !== expected) throw Error(`Use Node ${expected} from .nvmrc.`);
const env = { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH };
const timings = [];
const run = (file, args) => {
  const start = performance.now();
  execFileSync(file, args, { cwd: root, env, stdio: 'inherit' });
  timings.push({ command: args.join(' '), milliseconds: Math.round(performance.now() - start) });
};
run(process.execPath, ['scripts/check-android-release-integrity.js']);
const workflowTests = fs.readdirSync(path.join(root, 'scripts/workflow')).filter(n => n.endsWith('.test.cjs')).map(n => `scripts/workflow/${n}`);
run(process.execPath, ['--test', 'scripts/cloudflare-worker.test.cjs', 'scripts/cloudflare-verify.test.cjs', 'scripts/performance/check-budgets.test.cjs', 'scripts/rollback-cloudflare.test.cjs', ...workflowTests]);
run(process.execPath, ['--require', './scripts/register-typescript.cjs', '--test', 'functions/webRevision.test.cjs', 'web/src/hooks/webEfficientViews.test.cjs', 'web/src/contexts/authStartup.test.cjs', 'web/src/app/dashboard/finance/financeCopy.test.cjs', 'web/src/app/dashboard/finance/financeUi.test.cjs']);
run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--prefix', 'web', 'run', 'build']);
run(process.execPath, ['scripts/performance/check-budgets.cjs', 'web/out']);
run(process.execPath, ['scripts/prepare-cloudflare.cjs']);
fs.writeFileSync(path.join(root, 'output/cloudflare/build-timings.json'), JSON.stringify(timings, null, 2));
