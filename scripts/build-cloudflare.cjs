// Shared by local and hosted builds. Any failed command stops before deployment.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const expected = fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim().replace(/^v/, '');
if (process.versions.node !== expected) throw Error(`Use Node ${expected} from .nvmrc.`);
const env = { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH };
const run = (file, args) => execFileSync(file, args, { cwd: root, env, stdio: 'inherit' });
run(process.execPath, ['scripts/check-android-release-integrity.js']);
const workflowTests = fs.readdirSync(path.join(root, 'scripts/workflow')).filter(n => n.endsWith('.test.cjs')).map(n => `scripts/workflow/${n}`);
run(process.execPath, ['--test', 'scripts/cloudflare-worker.test.cjs', 'scripts/cloudflare-verify.test.cjs', ...workflowTests]);
run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--prefix', 'web', 'run', 'build']);
run(process.execPath, ['scripts/prepare-cloudflare.cjs']);
