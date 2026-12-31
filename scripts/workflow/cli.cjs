#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { runCheck, childEnvironment } = require('./checks.cjs');
const release = require('./release.cjs');
const s = require('./state.cjs');
const ROOT = path.resolve(__dirname, '../..');

function flags(args) {
  const result = { positional: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--fresh', '--replace'].includes(arg)) result[arg.slice(2)] = true;
    else if (['--base', '--evidence'].includes(arg)) { if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error(`Missing value for ${arg}`); result[arg.slice(2)] = args[++i]; }
    else if (['--files', '--tests'].includes(arg)) {
      const list = []; while (args[i + 1] && !args[i + 1].startsWith('--')) list.push(args[++i]);
      if (!list.length) throw Error(`Missing paths for ${arg}`); result[arg.slice(2)] = list;
    } else if (arg.startsWith('--')) throw Error(`Unknown option ${arg}`);
    else result.positional.push(arg);
  }
  return result;
}

function inspectCheckout(root) {
  const dependencyLinks = ['node_modules', 'functions/node_modules', 'web/node_modules']
    .filter(name => fs.lstatSync(path.join(root, name), { throwIfNoEntry: false })?.isSymbolicLink());
  const expoConfig = ['app.config.ts', 'app.config.js', 'app.json']
    .find(name => fs.existsSync(path.join(root, name))) ?? null;
  let typescript = false;
  try { require.resolve(path.resolve(root, 'node_modules/typescript')); typescript = true; }
  catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
  const head = s.git(root, 'rev-parse', '--verify', 'HEAD');
  return { head, expoConfig, typescript, dependencyLinks };
}

function doctor(root) {
  const node = process.versions.node.split('.').map(Number);
  if (node[0] < 22) throw Error('Use Node 22 or newer');
  const git = execFileSync('git', ['--version'], { cwd: root, encoding: 'utf8', env: childEnvironment() }).trim();
  let npm = null;
  try { npm = execFileSync('npm', ['--version'], { cwd: root, encoding: 'utf8', env: childEnvironment(), timeout: 10000 }).trim(); } catch {}
  return { node: process.version, nodeExecutable: process.execPath, git, npm, checkout: inspectCheckout(root), readyForLocalChecks: true, readyForNpmCommands: !!npm, note: 'Local preflight only. Release CLIs and credentials must be checked before their authorized stages; no installation, login, network request, or credential read is performed.' };
}

function freshness(root) {
  const ref = 'refs/remotes/origin/v4.6';
  try {
    execFileSync('git', ['fetch', '--no-tags', '--no-recurse-submodules', '--no-write-fetch-head',
      'origin', 'refs/heads/v4.6:' + ref], {
      cwd: root, timeout: 30000, stdio: 'pipe',
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
  } catch {
    throw Error('Could not fetch origin/v4.6. Latest source unverified. Check connectivity and Git access.');
  }
  const head = s.git(root, 'rev-parse', 'HEAD');
  const upstream = s.git(root, 'rev-parse', ref);
  const [ahead, behind] = s.git(root, 'rev-list', '--left-right', '--count', head + '...' + upstream)
    .split(/\s+/).map(Number);
  const dirty = Boolean(s.git(root, 'status', '--porcelain', '--untracked-files=normal'));
  const state = behind ? (ahead ? 'diverged' : 'behind') : (ahead ? 'ahead' : 'equal');
  return { head, upstream, ahead, behind, dirty, state,
    guidance: 'For current source inspect git show ' + upstream + ':<path>. Preserve local changes. Verify deployment separately.' };
}

async function main(root = ROOT, argv = process.argv.slice(2)) {
  const f = flags(argv), [command, action, detail] = f.positional;
  if (command === 'freshness') return freshness(root);
  if (command === 'doctor') return doctor(root);
  if (command === 'agent-inputs') return require('./agent-inputs.json');
  if (command === 'check') {
    const result = await runCheck(root, f.tests ? 'targeted' : action, { fresh: f.fresh, tests: f.tests || [] });
    if (!result.passed) process.exitCode = 1;
    return result;
  }
  if (command === 'release') {
    if (action === 'start') return release.start(root, { mode: detail, base: f.base, files: f.files, replace: f.replace });
    if (action === 'status') return release.status(root);
    if (action === 'record') {
      if (!f.evidence) throw Error('Supply --evidence with a local JSON file containing verified metadata only');
      const file = path.resolve(f.evidence), stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 8192 || s.privateFile(file)) throw Error('Unsafe or oversized evidence file');
      return release.record(root, detail, JSON.parse(fs.readFileSync(file, 'utf8')));
    }
    throw Error('Use release start, status, or record');
  }
  if (command === 'status' || command === 'handoff') {
    return { ...doctor(root), release: release.status(root), guidance: 'Keep task packets to goal, relevant files, acceptance criteria and exact checks. Resume preserved work only after confirming its worker stopped. Keep required checkpoints and final checks; avoid overlapping test commands.' };
  }
  if (!command || ['help', '-h'].includes(command)) return { usage: ['workflow freshness', 'workflow doctor', 'workflow agent-inputs', 'workflow check workflow-tests [--fresh]', 'workflow check --tests path/to/file.test.cjs ...', 'workflow check all-tests|android-integrity|functions-syntax|orson-domain', 'workflow release start pushweb|pushall|shipall --base REF --files FILE ... [--replace]', 'workflow release status', 'workflow release record STAGE --evidence /absolute/metadata.json', 'workflow handoff'], safety: 'Freshness fetches origin/v4.6. Other commands use local checks and evidence. No commits, pushes, deployments, OTA publication or global settings changes.' };
  throw Error(`Unknown workflow command: ${command}`);
}

if (require.main === module) main().then(result => {
  console.log(JSON.stringify(result, null, 2));
  if (result.behind > 0) process.exitCode = 1;
}).catch(error => { console.error(`Workflow blocked: ${error.message}`); process.exitCode = 1; });
module.exports = { main, flags, doctor };
