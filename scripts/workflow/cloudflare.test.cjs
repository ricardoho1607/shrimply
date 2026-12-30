const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture, gate } = require('./fixtures.cjs');
const release = require('./release.cjs');

test('Cloudflare PUSHWEB binds successful builds and live verification to the exact commit', async t => {
  const f = fixture(t);
  f.git('branch', '-m', 'v4.6');
  f.put('cloudflare/wrangler.jsonc', '{}'); f.git('add', '.'); f.git('commit', '-m', 'Cloudflare setup');
  const base = f.git('rev-parse', 'HEAD'); f.put('web/page.js', 'Cloudflare change');
  await release.start(f.root, { mode: 'pushweb', base, files: ['web/page.js'] });
  assert.equal(release.status(f.root).hosting, 'cloudflare');
  await release.record(f.root, 'gate', gate); f.git('add', '.'); f.git('commit', '-m', 'web release');
  const commit = f.git('rev-parse', 'HEAD'); await release.record(f.root, 'commit', { sha: commit });
  await release.record(f.root, 'push', { sha: commit, branch: 'v4.6', remoteVerified: true });
  assert.equal(release.status(f.root).next, 'cloudflare-start');
  await release.record(f.root, 'cloudflare-start', { commit, branch: 'v4.6', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'in_progress' });
  assert.equal(release.status(f.root).next, 'cloudflare');
  assert.equal(release.status(f.root).handoffReady, true);
  assert.equal(release.status(f.root).deploymentPending, true);
  assert.equal(release.status(f.root).recordedComplete, false);
  const evidence = { worker: 'shrimply-web', accountId: 'd54c227204771100a474a5b0117d7e93', status: 'SUCCESS', commit, versionId: '12345678-1234-1234-1234-123456789012', buildId: '87654321-1234-1234-1234-123456789012', deploymentUrl: release.DOMAIN, liveCommitVerified: true };
  await assert.rejects(release.record(f.root, 'cloudflare', { ...evidence, commit: base }), /exact-commit/);
  await assert.rejects(release.record(f.root, 'cloudflare', { ...evidence, worker: 'wrong-worker' }), /correct Worker/);
  await release.record(f.root, 'cloudflare', evidence);
  const verification = { pushedSha: commit, domain: release.DOMAIN, deploymentUrl: release.DOMAIN, domainMapped: true, httpStatus: 200, versionId: evidence.versionId, liveCommit: commit };
  await assert.rejects(release.record(f.root, 'verify', { ...verification, liveCommit: base }), /Final verification/);
  await release.record(f.root, 'verify', verification);
  assert.equal(release.status(f.root).recordedComplete, true);
  assert.equal(release.status(f.root).deploymentPending, false);
});

test('Cloudflare PUSHALL deploys backend changes before the automatic web push', () => {
  assert.deepEqual(release.stages('pushall', 'cloudflare'), ['gate', 'commit', 'firebase', 'push', 'cloudflare', 'android', 'verify']);
  assert.deepEqual(release.stages('pushweb', 'cloudflare'), ['gate', 'commit', 'push', 'cloudflare', 'verify']);
  assert.deepEqual(release.stages('pushall', 'cloudflare', true), ['gate', 'commit', 'firebase', 'push', 'cloudflare-start', 'android', 'cloudflare', 'verify']);
});

test('a running web build does not skip PUSHALL Firebase or Android work', async t => {
  const f = fixture(t); f.git('branch', '-m', 'v4.6');
  f.put('cloudflare/wrangler.jsonc', '{}'); f.git('add', '.'); f.git('commit', '-m', 'Cloudflare setup');
  const base = f.git('rev-parse', 'HEAD'); f.put('functions/index.js', '// changed backend');
  await release.start(f.root, { mode: 'pushall', base, files: ['functions/index.js'] });
  await release.record(f.root, 'gate', gate); f.git('add', '.'); f.git('commit', '-m', 'release');
  const commit = f.git('rev-parse', 'HEAD'); await release.record(f.root, 'commit', { sha: commit });
  await assert.rejects(release.record(f.root, 'push', { sha: commit, branch: 'v4.6', remoteVerified: true }), /next is firebase/);
  await release.record(f.root, 'firebase', { targets: ['functions'], verified: true });
  await release.record(f.root, 'push', { sha: commit, branch: 'v4.6', remoteVerified: true });
  await release.record(f.root, 'cloudflare-start', { commit, branch: 'v4.6', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'queued' });
  assert.equal(release.status(f.root).handoffReady, false);
  assert.equal(release.status(f.root).next, 'android');
  await release.record(f.root, 'android', { platform: 'android', channel: 'production', commit, url: 'https://expo.dev/accounts/test/projects/test/updates/group', group: 'fixture-group', channelVerified: true });
  assert.equal(release.status(f.root).handoffReady, true);
  assert.equal(release.status(f.root).recordedComplete, false);
  assert.equal(release.status(f.root).next, 'cloudflare');
});

test('handoff rejects known failures, wrong commits and non-production runs', () => {
  const commit = 'a'.repeat(40), record = { commit, branch: 'v4.6' };
  const run = { commit, branch: 'v4.6', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'in_progress' };
  for (const change of [{ commit: 'b'.repeat(40) }, { branch: 'feature' }, { status: 'completed', conclusion: 'failure' }, { status: 'completed', conclusion: 'cancelled' }, { status: 'waiting' }, { status: 'in_progress', conclusion: 'failure' }]) {
    assert.throws(() => release.evidenceFor('cloudflare-start', { ...run, ...change }, record), /no known failure/);
  }
  const oldBranch = { branch: 'v4.1' };
  assert.throws(() => release.evidenceFor('cloudflare-start', { ...run, ...oldBranch }, { ...record, ...oldBranch }), /production run/);
  assert.equal(release.evidenceFor('cloudflare-start', { ...run, status: 'completed', conclusion: 'success' }, record).conclusion, 'success');
});

test('GitHub build evidence requires the exact repository run URL and commit', () => {
  const base = { worker: 'shrimply-web', accountId: 'd54c227204771100a474a5b0117d7e93', status: 'SUCCESS', commit: 'a'.repeat(40), versionId: '12345678-1234-1234-1234-123456789012', buildProvider: 'github', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', deploymentUrl: release.DOMAIN, liveCommitVerified: true };
  assert.equal(release.evidenceFor('cloudflare', base, { commit: base.commit }).buildProvider, 'github');
  assert.throws(() => release.evidenceFor('cloudflare', { ...base, buildUrl: 'https://github.com/other/repo/actions/runs/12345' }, { commit: base.commit }), /exact-commit/);
  assert.throws(() => release.evidenceFor('cloudflare', { ...base, commit: 'b'.repeat(40) }, { commit: base.commit }), /exact-commit/);
});
