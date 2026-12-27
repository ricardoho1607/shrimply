const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fixture, gate } = require('./fixtures.cjs');
const release = require('./release.cjs');
const state = require('./state.cjs');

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

test('historical Vercel journals without a hosting property remain readable', async t => {
  const f = await ready(t);
  const journal = state.readState(f.root, 'release.json');
  delete journal.hosting;
  journal.binding = state.digest(JSON.stringify([journal.mode, journal.base, journal.startCommit, journal.branch, journal.files, journal.sourceFingerprint, journal.firebaseTargets]));
  state.writeState(f.root, 'release.json', journal);
  assert.equal(release.status(f.root).hosting, 'vercel');
  assert.equal(release.status(f.root).next, 'gate');
});

test('scope mismatch identifies dependency links and absent files without exposing credentials', async t => {
  const f = fixture(t);
  f.put('web/page.js', 'changed');
  f.put('private/credentials.json', 'do not print');
  fs.symlinkSync('web', path.join(f.root, 'node_modules'), 'dir');
  const options = { mode: 'pushweb', base: 'HEAD', files: ['web/page.js', 'web/missing.js'] };
  await assert.rejects(release.start(f.root, options), error => {
    assert.match(error.message, /unexpected.*node_modules/);
    assert.match(error.message, /missing.*web\/missing.js/);
    assert.doesNotMatch(error.message, /private|credentials.json|do not print/);
    return true;
  });
  assert.equal(release.status(f.root).next, 'start');
  assert.equal(fs.readlinkSync(path.join(f.root, 'node_modules')), 'web');
});

test('stale journal says whether branch or sources changed and still blocks reuse', async t => {
  const f = await ready(t);
  f.git('checkout', '-b', 'other');
  assert.throws(() => release.status(f.root), /branch changed.*current branch/i);
  f.git('checkout', 'workflow-test');
  f.put('web/page.js', 'newer');
  assert.throws(() => release.status(f.root), /branch changed.*source files/i);
});
