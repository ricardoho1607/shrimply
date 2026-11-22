const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fixture } = require('./fixtures.cjs');
const release = require('./release.cjs');
const state = require('./state.cjs');
const gate = { passed: true, checks: { git: true, secrets: true, androidIdentity: true, androidIntegrity: true, changedCode: true } };

async function ready(t, mode = 'pushweb', file = 'web/page.js') {
  const f = fixture(t); f.base = f.git('rev-parse', 'HEAD');
  f.put(file, 'after\n');
  await release.start(f.root, { mode, base: f.base, files: [file] });
  return f;
}

test('pre-commit gate binds to the exact commit, enforces stage order and resumes without remote actions', async t => {
  const f = await ready(t);
  assert.equal(release.status(f.root).next, 'gate');
  await assert.rejects(release.record(f.root, 'push', {}), /order/);
  await assert.rejects(release.record(f.root, 'gate', { passed: true }), /incomplete/);
  await release.record(f.root, 'gate', gate);
  f.git('add', 'web/page.js'); f.git('commit', '-m', 'web change'); const sha = f.git('rev-parse', 'HEAD');
  await release.record(f.root, 'commit', { sha });
  await assert.rejects(release.record(f.root, 'push', { sha, branch: 'wrong', remoteVerified: true }), /exact/);
  await release.record(f.root, 'push', { sha, branch: 'workflow-test', remoteVerified: true });
  await assert.rejects(release.record(f.root, 'vercel', { project: 'web', status: 'READY', commit: sha, deploymentUrl: 'https://example.vercel.app' }), /project out/);
  await release.record(f.root, 'vercel', { project: 'out', status: 'READY', commit: sha, deploymentUrl: 'https://example.vercel.app' });
  assert.equal(release.status(f.root).next, 'verify');
  await assert.rejects(release.record(f.root, 'verify', { pushedSha: sha, domain: release.DOMAIN, deploymentUrl: 'https://wrong.vercel.app', domainMapped: true, httpStatus: 200 }), /Final verification/);
  await release.record(f.root, 'verify', { pushedSha: sha, domain: release.DOMAIN, deploymentUrl: 'https://example.vercel.app', domainMapped: true, httpStatus: 200 });
  assert.equal(release.status(f.root).recordedComplete, true);
  const record = state.readState(f.root, 'release.json'); record.evidence.gate.at = new Date(Date.now() - release.FRESH_MS - 100).toISOString();
  state.writeState(f.root, 'release.json', record);
  assert.equal(release.status(f.root).next, 'gate');
});

test('source changes, branch switches, wrong scopes and credentials invalidate release evidence', async t => {
  const f = await ready(t);
  f.put('web/new.js', '// untracked source');
  assert.throws(() => release.status(f.root), /inputs or branch changed/);
  fs.unlinkSync(path.join(f.root, 'web/new.js'));
  f.git('checkout', '-b', 'another');
  assert.throws(() => release.status(f.root), /inputs or branch changed/);
  await assert.rejects(release.start(f.root, { mode: 'pushweb', base: f.base, files: ['.env.local'], replace: true }), /credentials/);
  await assert.rejects(release.start(f.root, { mode: 'pushweb', base: f.base, files: ['package.json'], replace: true }), /exactly match/);
});

test('PUSHWEB rejects Firebase and native changes; PUSHALL requires exact Firebase and Android evidence', async t => {
  const f = fixture(t), base = f.git('rev-parse', 'HEAD'); f.put('functions/index.js', '// changed');
  await assert.rejects(release.start(f.root, { mode: 'pushweb', base, files: ['functions/index.js'] }), /Firebase/);
  await release.start(f.root, { mode: 'SHIPALL', base, files: ['functions/index.js'] });
  assert.deepEqual(release.status(f.root).firebaseTargets, ['functions']);
  assert.deepEqual(release.stages('pushall'), ['gate', 'commit', 'push', 'vercel', 'firebase', 'android', 'verify']);
  assert.throws(() => release.evidenceFor('firebase', { targets: [], skipped: true }, { firebaseTargets: ['functions'] }), /affected targets/);
  assert.throws(() => release.evidenceFor('android', { platform: 'ios' }, { commit: base }), /Android only/);
  const record = { commit: base };
  assert.throws(() => release.evidenceFor('android', { platform: 'android', channel: 'production', commit: base, url: 'https://evil.invalid/update', group: 'group', channelVerified: true }, record), /Android only/);
  assert.equal(release.evidenceFor('android', { platform: 'android', channel: 'production', commit: base, url: 'https://expo.dev/accounts/test/projects/test/updates/group', group: 'group', channelVerified: true }, record).platform, 'android');
});

test('deletions bind across commit and source changes invalidate an already recorded commit', async t => {
  const f = fixture(t), base = f.git('rev-parse', 'HEAD'); fs.unlinkSync(path.join(f.root, 'web/page.js'));
  await release.start(f.root, { mode: 'pushweb', base, files: ['web/page.js'] });
  await release.record(f.root, 'gate', gate); f.git('add', 'web/page.js'); f.git('commit', '-m', 'remove page');
  await release.record(f.root, 'commit', { sha: f.git('rev-parse', 'HEAD') });
  f.put('web/new.js', '// changed'); f.git('add', 'web/new.js'); f.git('commit', '-m', 'new commit');
  assert.throws(() => release.status(f.root), /changed/);
});

test('configuration changes and malformed journal stages fail closed', async t => {
  const f = await ready(t);
  const record = state.readState(f.root, 'release.json'); record.evidence.push = {};
  state.writeState(f.root, 'release.json', record);
  assert.throws(() => release.status(f.root), /Malformed/);
  f.put('firebase.json', '{}');
  assert.throws(() => release.firebaseTargets(f.root, ['firebase.json']), /configuration changed/);
});

test('mode/base tampering is rejected and generated output does not invalidate frozen sources', async t => {
  const f = await ready(t);
  f.put('output/preview.txt', 'unrelated generated preview');
  assert.equal(release.status(f.root).next, 'gate');
  const record = state.readState(f.root, 'release.json'); record.mode = 'pushall';
  state.writeState(f.root, 'release.json', record);
  assert.throws(() => release.status(f.root), /binding changed/);
});

test('Cloudflare PUSHWEB binds successful builds and live verification to the exact commit', async t => {
  const f = fixture(t);
  f.git('branch', '-m', 'v4.5');
  f.put('cloudflare/wrangler.jsonc', '{}'); f.git('add', '.'); f.git('commit', '-m', 'Cloudflare setup');
  const base = f.git('rev-parse', 'HEAD'); f.put('web/page.js', 'Cloudflare change');
  await release.start(f.root, { mode: 'pushweb', base, files: ['web/page.js'] });
  assert.equal(release.status(f.root).hosting, 'cloudflare');
  await release.record(f.root, 'gate', gate); f.git('add', '.'); f.git('commit', '-m', 'web release');
  const commit = f.git('rev-parse', 'HEAD'); await release.record(f.root, 'commit', { sha: commit });
  await release.record(f.root, 'push', { sha: commit, branch: 'v4.5', remoteVerified: true });
  assert.equal(release.status(f.root).next, 'cloudflare-start');
  await release.record(f.root, 'cloudflare-start', { commit, branch: 'v4.5', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'in_progress' });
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
  const f = fixture(t); f.git('branch', '-m', 'v4.5');
  f.put('cloudflare/wrangler.jsonc', '{}'); f.git('add', '.'); f.git('commit', '-m', 'Cloudflare setup');
  const base = f.git('rev-parse', 'HEAD'); f.put('functions/index.js', '// changed backend');
  await release.start(f.root, { mode: 'pushall', base, files: ['functions/index.js'] });
  await release.record(f.root, 'gate', gate); f.git('add', '.'); f.git('commit', '-m', 'release');
  const commit = f.git('rev-parse', 'HEAD'); await release.record(f.root, 'commit', { sha: commit });
  await assert.rejects(release.record(f.root, 'push', { sha: commit, branch: 'v4.5', remoteVerified: true }), /next is firebase/);
  await release.record(f.root, 'firebase', { targets: ['functions'], verified: true });
  await release.record(f.root, 'push', { sha: commit, branch: 'v4.5', remoteVerified: true });
  await release.record(f.root, 'cloudflare-start', { commit, branch: 'v4.5', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'queued' });
  assert.equal(release.status(f.root).handoffReady, false);
  assert.equal(release.status(f.root).next, 'android');
  await release.record(f.root, 'android', { platform: 'android', channel: 'production', commit, url: 'https://expo.dev/accounts/test/projects/test/updates/group', group: 'fixture-group', channelVerified: true });
  assert.equal(release.status(f.root).handoffReady, true);
  assert.equal(release.status(f.root).recordedComplete, false);
  assert.equal(release.status(f.root).next, 'cloudflare');
});

test('handoff rejects known failures, wrong commits and non-production runs', () => {
  const commit = 'a'.repeat(40), record = { commit, branch: 'v4.5' };
  const run = { commit, branch: 'v4.5', buildId: '12345', buildUrl: 'https://github.com/ricardoho1607/shrimply/actions/runs/12345', status: 'in_progress' };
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

test('historical Vercel journals without a hosting property remain readable', async t => {
  const f = await ready(t);
  const journal = state.readState(f.root, 'release.json');
  delete journal.hosting;
  journal.binding = state.digest(JSON.stringify([journal.mode, journal.base, journal.startCommit, journal.branch, journal.files, journal.sourceFingerprint, journal.firebaseTargets]));
  state.writeState(f.root, 'release.json', journal);
  assert.equal(release.status(f.root).hosting, 'vercel');
  assert.equal(release.status(f.root).next, 'gate');
});
