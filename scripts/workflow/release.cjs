const fs = require('node:fs');
const path = require('node:path');
const s = require('./state.cjs');
const RECORD = 'release.json';
const DOMAIN = 'https://www.shrimplytech.com';
const FRESH_MS = 15 * 60 * 1000;
const canonicalMode = value => { const mode = String(value).toLowerCase(); if (mode === 'shipall') return 'pushall'; if (!['pushall', 'pushweb'].includes(mode)) throw Error('Mode must be pushweb, pushall, or shipall'); return mode; };
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sha = (root, ref) => s.git(root, 'rev-parse', '--verify', `${ref}^{commit}`);
const changed = (root, base, commit) => s.gitFiles(root, 'diff', '--no-renames', '--name-only', '-z', base, commit).sort();
const branch = root => { const value = s.git(root, 'symbolic-ref', '--short', 'HEAD'); if (!value) throw Error('Release requires a branch'); return value; };
// Old Vercel journals remain readable. New Cloudflare releases publish Firebase before
// pushing, because that push automatically publishes the web client.
const stages = (mode, hosting = 'vercel', webHandoff = false) => hosting === 'cloudflare' && webHandoff
  ? ['gate', 'commit', ...(mode === 'pushall' ? ['firebase'] : []), 'push', 'cloudflare-start', ...(mode === 'pushall' ? ['android'] : []), 'cloudflare', 'verify']
  : ['gate', 'commit', ...(hosting === 'cloudflare' && mode === 'pushall' ? ['firebase'] : []), 'push', hosting, ...(mode === 'pushall' ? [...(hosting === 'vercel' ? ['firebase'] : []), 'android'] : []), 'verify'];
const binding = r => s.digest(JSON.stringify([r.mode, r.base, r.startCommit, r.branch, r.files, r.sourceFingerprint, r.firebaseTargets, ...(r.hosting ? [r.hosting] : []), ...(r.webHandoff !== undefined ? [r.webHandoff] : [])]));
const https = value => { try { const u = new URL(value); return typeof value === 'string' && value.length < 2048 && u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash; } catch { return false; } };

function firebaseTargets(root, files) {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
  if (files.some(n => ['firebase.json', '.firebaserc'].includes(n))) throw Error('Firebase configuration changed: resolve affected targets manually before starting a release record');
  const targets = new Set();
  for (const [section, key, target] of [['firestore', 'rules', 'firestore:rules'], ['firestore', 'indexes', 'firestore:indexes'], ['storage', 'rules', 'storage']]) {
    const part = config[section];
    if (Array.isArray(part)) throw Error('Multi-database Firebase configuration needs explicit release planning');
    if (part?.[key] && files.includes(part[key])) targets.add(target);
  }
  const sources = Array.isArray(config.functions) ? config.functions : [config.functions].filter(Boolean);
  for (const source of sources) if (source.source && files.some(n => n.startsWith(`${source.source}/`))) targets.add(source.codebase ? `functions:${source.codebase}` : 'functions');
  const hosts = Array.isArray(config.hosting) ? config.hosting : [config.hosting].filter(Boolean);
  for (const host of hosts) if (host.public && files.some(n => n.startsWith(`${host.public}/`))) targets.add(host.target ? `hosting:${host.target}` : 'hosting');
  if (files.some(n => /(?:^|\/)(?:firestore.*\.(?:rules|json)|storage\.rules)$/.test(n) && ![config.firestore?.rules, config.firestore?.indexes, config.storage?.rules].includes(n))) throw Error('Unmapped Firebase rules/configuration need manual release planning');
  return [...targets].sort();
}

function pendingFiles(root) {
  return [...new Set([
    ...s.gitFiles(root, 'diff', '--no-renames', '--name-only', '-z'),
    ...s.gitFiles(root, 'diff', '--cached', '--no-renames', '--name-only', '-z'),
    ...s.gitFiles(root, 'ls-files', '--others', '--exclude-standard', '-z').filter(n => !s.generated(n)),
  ])].sort();
}

function validateCurrent(root, record) {
  if (!record || !['pushall', 'pushweb'].includes(record.mode) || !Array.isArray(record.files) || !record.files.length || !record.evidence || typeof record.evidence !== 'object' || Array.isArray(record.evidence) || !Array.isArray(record.firebaseTargets) || !/^[a-f0-9]{64}$/.test(record.sourceFingerprint) || !/^[a-f0-9]{40}$/.test(record.base) || !/^[a-f0-9]{40}$/.test(record.startCommit) || (record.commit && !/^[a-f0-9]{40}$/.test(record.commit))) throw Error('Malformed release record');
  if (record.binding !== binding(record)) throw Error('Release mode/base/scope binding changed; start a new record');
  if (record.hosting && !['vercel', 'cloudflare'].includes(record.hosting)) throw Error('Unknown release hosting provider');
  if (record.webHandoff !== undefined && (record.webHandoff !== true || record.hosting !== 'cloudflare')) throw Error('Invalid web handoff mode');
  let missing = false;
  for (const stage of stages(record.mode, record.hosting, record.webHandoff)) {
    if (!record.evidence[stage]) { missing = true; continue; }
    if (missing || !Number.isFinite(Date.parse(record.evidence[stage].at)) || Date.parse(record.evidence[stage].at) > Date.now() + 1000) throw Error('Malformed release stage ordering or timestamp');
    evidenceFor(stage, record.evidence[stage], record, record.commit || record.startCommit);
  }
  if (Object.keys(record.evidence).some(stage => !stages(record.mode, record.hosting, record.webHandoff).includes(stage))) throw Error('Malformed release stage');
  const branchChanged = branch(root) !== record.branch;
  if (branchChanged || s.sourceFingerprint(root) !== record.sourceFingerprint) {
    const reason = branchChanged ? 'current branch differs from the journal' : 'source files differ from the journal';
    throw Error(`Release inputs or branch changed: ${reason}. Start a new release record; do not reuse old evidence.`);
  }
  const head = sha(root, 'HEAD');
  const expected = record.commit || record.startCommit;
  if (head !== expected && record.commit) throw Error('Release commit changed; start a new record');
  if (!record.commit && head !== record.startCommit) {
    if (!equal(changed(root, record.base, head), record.files) || pendingFiles(root).length) throw Error('Commit does not match the frozen release scope');
  }
  if (record.commit && pendingFiles(root).length) throw Error('Release has uncommitted source changes');
  return head;
}

function scopeDifference(actual, scope) {
  function difference(left, right) {
    const known = new Set(right);
    const extra = left.filter(name => !known.has(name));
    const sample = extra.slice(0, 5).map(name => s.privateFile(name) ? '[redacted]' : JSON.stringify(name.slice(0, 180)));
    if (extra.length > 5) sample.push(`and ${extra.length - 5} more`);
    return sample.join(', ') || 'none';
  }
  return `unexpected: ${difference(actual, scope)}; missing: ${difference(scope, actual)}`;
}

async function start(root, { mode, base, files, replace = false }) {
  mode = canonicalMode(mode);
  if (!base || !files?.length) throw Error('Release start requires --base and explicit --files');
  if (files.some(n => s.generated(n) || s.privateFile(n))) throw Error('Generated output and credentials cannot be release inputs');
  return s.locked(root, async () => {
    const previous = s.readState(root, RECORD);
    if (previous && !replace) throw Error('A release record already exists. Use status to resume, or --replace to start a new record.');
    const startCommit = sha(root, 'HEAD'), baseCommit = sha(root, base);
    s.git(root, 'merge-base', '--is-ancestor', baseCommit, startCommit);
    const scope = [...new Set(files)].sort();
    const actual = [...new Set([...changed(root, baseCommit, startCommit), ...pendingFiles(root)])].sort();
    if (!equal(actual, scope)) throw Error(`Explicit files must exactly match committed changes since base plus pending source changes (${scopeDifference(actual, scope)}). Isolate unrelated changes before retrying.`);
    s.fileManifest(root, scope);
    const targets = firebaseTargets(root, scope);
    if (mode === 'pushweb' && targets.length) throw Error('PUSHWEB cannot release Firebase changes; choose the authorized release scope');
    if (mode === 'pushweb' && scope.some(n => /^(?:app|android|ios|orson)\/|^(?:app\.json|app\.config\.[cm]?js|eas\.json)$/.test(n))) throw Error('PUSHWEB cannot include native app changes');
    const hosting = fs.existsSync(path.join(root, 'cloudflare/wrangler.jsonc')) ? 'cloudflare' : 'vercel';
    const record = { mode, hosting, ...(hosting === 'cloudflare' ? { webHandoff: true } : {}), base: baseCommit, startCommit, branch: branch(root), files: scope, sourceFingerprint: s.sourceFingerprint(root), firebaseTargets: targets, evidence: {}, createdAt: new Date().toISOString() };
    record.binding = binding(record);
    if (previous) s.writeState(root, `release-archive-${Date.now()}.json`, previous);
    s.writeState(root, RECORD, record);
    return status(root);
  });
}

function nextStage(record, now = Date.now()) {
  if (record.evidence.gate && now - Date.parse(record.evidence.gate.at) >= FRESH_MS) return 'gate';
  return stages(record.mode, record.hosting, record.webHandoff).find(stage => !record.evidence[stage] || (stage === 'verify' && now - Date.parse(record.evidence.verify.at) >= FRESH_MS)) || null;
}

function status(root) {
  const record = s.readState(root, RECORD);
  if (!record) return { release: null, next: 'start', note: 'No release record. No remote action has been performed.' };
  validateCurrent(root, record);
  const next = nextStage(record);
  const handoffReady = record.webHandoff === true && !!record.evidence['cloudflare-start'] && (record.mode !== 'pushall' || !!record.evidence.android);
  return { mode: record.mode, hosting: record.hosting || 'vercel', commit: record.commit || null, branch: record.branch, base: record.base, files: record.files, firebaseTargets: record.firebaseTargets, stages: stages(record.mode, record.hosting, record.webHandoff).map(name => ({ name, recorded: Boolean(record.evidence[name]), at: record.evidence[name]?.at || null })), next, handoffReady, deploymentPending: handoffReady && (!record.evidence.cloudflare || !record.evidence.verify), recordedComplete: !next, buildUrl: record.evidence['cloudflare-start']?.buildUrl || null, vercelUrl: record.evidence.vercel?.deploymentUrl || null, cloudflareVersion: record.evidence.cloudflare?.versionId || null, androidUrl: record.evidence.android?.url || null, note: 'Records are coordinator-supplied evidence, not independent remote verification. A handoff confirms submission, not a successful live deployment. Reverify live pointers when resuming. No Git or deployment commands are executed by this tool.' };
}

function evidenceFor(stage, input, record, head) {
  const e = input || {};
  if (stage === 'gate') {
    const required = ['git', 'secrets', 'androidIdentity', 'androidIntegrity', 'changedCode'];
    if (e.passed !== true || !required.every(key => e.checks?.[key] === true)) throw Error('Fresh compact gate evidence is incomplete');
    return { passed: true, checks: Object.fromEntries(required.map(k => [k, true])) };
  }
  if (stage === 'commit') {
    if (e.sha !== head || !/^[a-f0-9]{40}$/.test(e.sha)) throw Error('Commit evidence must match HEAD');
    return { sha: head };
  }
  if (stage === 'push') {
    if (e.sha !== record.commit || e.branch !== record.branch || e.remoteVerified !== true) throw Error('Push needs the exact remotely verified commit and branch');
    return { sha: e.sha, branch: e.branch, remoteVerified: true };
  }
  if (stage === 'vercel') {
    if (e.project !== 'out' || e.status !== 'READY' || e.commit !== record.commit || !https(e.deploymentUrl) || !new URL(e.deploymentUrl).hostname.endsWith('.vercel.app')) throw Error('Vercel needs project out, READY, matching commit and deployment URL');
    return { project: 'out', status: 'READY', commit: e.commit, deploymentUrl: e.deploymentUrl };
  }
  if (stage === 'cloudflare-start') {
    const validStatus = ['queued', 'in_progress', 'completed'].includes(e.status) && (e.status === 'completed' ? e.conclusion === 'success' : !e.conclusion);
    if (e.commit !== record.commit || e.branch !== record.branch || e.branch !== 'v4.6' || typeof e.buildId !== 'string' || !/^\d{1,20}$/.test(e.buildId) || e.buildUrl !== `https://github.com/ricardoho1607/shrimply/actions/runs/${e.buildId}` || !validStatus) throw Error('Cloudflare handoff needs an accepted exact-commit production run with no known failure');
    return { commit: e.commit, branch: e.branch, buildId: e.buildId, buildUrl: e.buildUrl, status: e.status, ...(e.status === 'completed' ? { conclusion: 'success' } : {}) };
  }
  if (stage === 'cloudflare') {
    const githubBuild = e.buildProvider === 'github';
    const validBuild = githubBuild ? /^\d{1,20}$/.test(e.buildId) && e.buildUrl === `https://github.com/ricardoho1607/shrimply/actions/runs/${e.buildId}` : (!e.buildProvider || e.buildProvider === 'cloudflare') && /^[a-f0-9-]{36}$/.test(e.buildId);
    if (e.worker !== 'shrimply-web' || e.accountId !== 'd54c227204771100a474a5b0117d7e93' || e.status !== 'SUCCESS' || e.commit !== record.commit || !/^[a-f0-9-]{36}$/.test(e.versionId) || !validBuild || e.deploymentUrl !== DOMAIN || e.liveCommitVerified !== true) throw Error('Cloudflare needs the correct Worker/account, successful exact-commit build, version, and live commit verification');
    return { worker: e.worker, accountId: e.accountId, status: e.status, commit: e.commit, versionId: e.versionId, buildId: e.buildId, ...(githubBuild ? { buildProvider: 'github', buildUrl: e.buildUrl } : {}), deploymentUrl: DOMAIN, liveCommitVerified: true };
  }
  if (stage === 'firebase') {
    if (!equal(e.targets, record.firebaseTargets) || (record.firebaseTargets.length ? e.verified !== true : e.skipped !== true)) throw Error('Firebase evidence must match the affected targets, or explicitly confirm an empty skip');
    return { targets: record.firebaseTargets, verified: !!record.firebaseTargets.length, skipped: !record.firebaseTargets.length };
  }
  if (stage === 'android') {
    if (e.platform !== 'android' || e.channel !== 'production' || e.commit !== record.commit || !https(e.url) || !['expo.dev', 'www.expo.dev'].includes(new URL(e.url).hostname) || typeof e.group !== 'string' || !e.group || e.channelVerified !== true) throw Error('OTA needs verified production channel, Android only, matching commit and Expo update identity');
    return { platform: 'android', channel: 'production', commit: e.commit, url: e.url, group: e.group.slice(0, 150), channelVerified: true };
  }
  if (stage === 'verify') {
    const hosting = record.hosting || 'vercel';
    const deployed = record.evidence[hosting];
    if (e.pushedSha !== record.commit || e.domain !== DOMAIN || e.deploymentUrl !== deployed.deploymentUrl || e.domainMapped !== true || !Number.isInteger(e.httpStatus) || e.httpStatus < 200 || e.httpStatus >= 300 || (hosting === 'cloudflare' && (e.versionId !== deployed.versionId || e.liveCommit !== record.commit)) || (record.mode === 'pushall' && e.androidGroup !== record.evidence.android.group)) throw Error('Final verification needs fresh exact remote Git, domain mapping, successful HTTP, and applicable Android channel evidence');
    return { pushedSha: e.pushedSha, domain: DOMAIN, deploymentUrl: e.deploymentUrl, domainMapped: true, httpStatus: e.httpStatus, ...(hosting === 'cloudflare' ? { versionId: e.versionId, liveCommit: e.liveCommit } : {}), ...(record.mode === 'pushall' ? { androidGroup: e.androidGroup } : {}) };
  }
  throw Error('Unknown release stage');
}

async function record(root, stage, input) {
  return s.locked(root, async () => {
    const release = s.readState(root, RECORD);
    const head = validateCurrent(root, release);
    if (stage !== nextStage(release) && !(stage === 'verify' && !nextStage(release))) throw Error(`Record stages in order; next is ${nextStage(release) || 'already complete'}`);
    if (stage === 'commit' && (!equal(changed(root, release.base, head), release.files) || pendingFiles(root).length)) throw Error('Committed files must exactly match intended release scope');
    const evidence = evidenceFor(stage, input, release, head);
    if (stage === 'commit') release.commit = head;
    release.evidence[stage] = { ...evidence, at: new Date().toISOString() };
    s.writeState(root, RECORD, release);
    return status(root);
  });
}

module.exports = { canonicalMode, stages, firebaseTargets, validateCurrent, start, status, record, evidenceFor, nextStage, DOMAIN, FRESH_MS };
