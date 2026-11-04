const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function releaseMetadata() {
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  if (!/^[a-f0-9]{40}$/.test(commit)) throw Error('Cannot identify the web release commit.');
  const ciCommit = process.env.WORKERS_CI_COMMIT_SHA || (process.env.GITHUB_ACTIONS === 'true' ? process.env.GITHUB_SHA : undefined);
  if (ciCommit && ciCommit !== commit) throw Error('Build commit does not match the push event.');
  const dirty = !!execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root, encoding: 'utf8' }).trim();
  if ((process.env.WORKERS_CI === '1' || process.env.GITHUB_ACTIONS === 'true') && dirty) throw Error('Build changed tracked sources; commit the generated changes before deploying.');
  return { provider: 'cloudflare', worker: 'shrimply-web', commit, dirty };
}

module.exports = { releaseMetadata };
