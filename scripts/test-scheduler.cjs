const { spawn } = require('node:child_process');
const { performance } = require('node:perf_hooks');

function options(argv, cores) {
  let serial = true, workers = Math.min(4, Math.max(1, cores));
  for (const value of argv) {
    if (value === '--serial') serial = true;
    else if (value === '--parallel') serial = false;
    else if (/^--workers=\d+$/.test(value)) workers = Number(value.slice(10));
    else throw Error(`Unknown test-runner option: ${value}`);
  }
  if (!Number.isInteger(workers) || workers < 1 || workers > 32) throw Error('Workers must be between 1 and 32');
  return { serial, workers };
}

async function schedule(groups, { workers = 4, serial = false, preload, spawnChild = spawn, onResult = () => {} } = {}) {
  if (!Number.isInteger(workers) || workers < 1 || workers > 32) throw Error('Invalid worker budget');
  const active = new Set(), processGroups = new Set(), results = [];
  let interrupted = false;
  const signalAll = signal => {
    interrupted = true;
    for (const child of active) {
      try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, signal); else child.kill(signal); } catch (error) { if (error.code !== 'ESRCH') throw error; }
    }
  };
  let killTimer;
  const interrupt = () => {
    signalAll('SIGTERM');
    killTimer ||= setTimeout(() => signalAll('SIGKILL'), 3000);
    killTimer.unref();
  };
  process.on('SIGINT', interrupt); process.on('SIGTERM', interrupt);
  const concurrency = serial ? 1 : Math.min(workers, groups.length);
  async function run(group, budget) {
    if (interrupted) return;
    const started = performance.now();
    const args = ['--require', preload, '--test', `--test-concurrency=${budget}`, ...group.files];
    const result = await new Promise(resolve => {
      let child;
      const env = { ...process.env, PATH: `${require('node:path').dirname(process.execPath)}${require('node:path').delimiter}${process.env.PATH || ''}` };
      delete env.NODE_TEST_CONTEXT;
      try { child = spawnChild(process.execPath, args, { cwd: group.cwd, env, stdio: 'inherit', shell: false, detached: process.platform !== 'win32' }); }
      catch (error) { return resolve({ code: 1, error: error.message }); }
      active.add(child);
      if (child.pid) processGroups.add(child.pid);
      child.once('error', error => { active.delete(child); resolve({ code: 1, error: error.message }); });
      child.once('close', (code, signal) => { active.delete(child); resolve({ code: code ?? 1, signal }); });
    });
    const summary = { name: group.name, files: group.files.length, workers: budget, durationMs: Math.round(performance.now() - started), ...result };
    results.push(summary); onResult(summary);
  }
  try {
    if (!groups.length) return { exitCode: 0, results };
    if (concurrency === 1) {
      for (const group of groups) await run(group, workers);
    } else {
      let cursor = 0;
      const lanes = Array.from({ length: concurrency }, (_, index) => Math.floor(workers / concurrency) + (index < workers % concurrency ? 1 : 0));
      await Promise.all(lanes.map(async budget => { while (cursor < groups.length && !interrupted) await run(groups[cursor++], budget); }));
    }
    return { exitCode: interrupted || results.length !== groups.length || results.some(r => r.code !== 0) ? 1 : 0, results };
  } finally {
    if (interrupted && process.platform !== 'win32') {
      for (const pid of processGroups) { try { process.kill(-pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; } }
    }
    clearTimeout(killTimer); process.off('SIGINT', interrupt); process.off('SIGTERM', interrupt);
  }
}

module.exports = { options, schedule };
