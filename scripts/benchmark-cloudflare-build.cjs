// Run only on a fresh CI checkout. Never deletes a developer's existing cache.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
if (fs.existsSync(path.join(root, 'web/.next/cache'))) throw Error('Use a fresh checkout with no existing Next compiler cache.');
const timingsFile = path.join(root, 'output/cloudflare/build-timings.json');
function build() {
  execFileSync(process.execPath, ['scripts/build-cloudflare.cjs'], { cwd: root, stdio: 'inherit' });
  return JSON.parse(fs.readFileSync(timingsFile, 'utf8'));
}
const cold = build();
const warm = build();
const webTime = rows => rows.find(row => row.command === '--prefix web run build').milliseconds;
const result = {
  commit: require('./cloudflare-release.cjs').releaseMetadata().commit,
  method: 'Two builds on the same runner and checkout, dependencies already installed; first without a Next cache, second with the resulting cache. No deployment.',
  coldWebBuildMs: webTime(cold), warmWebBuildMs: webTime(warm),
  coldTotalMs: cold.reduce((n, row) => n + row.milliseconds, 0), warmTotalMs: warm.reduce((n, row) => n + row.milliseconds, 0),
};
result.webBuildReductionPercent = Math.round((1 - result.warmWebBuildMs / result.coldWebBuildMs) * 1000) / 10;
fs.writeFileSync(path.join(root, 'output/cloudflare/build-benchmark.json'), JSON.stringify(result, null, 2));
console.log('SHRIMPLY_BUILD_BENCHMARK ' + JSON.stringify(result));
