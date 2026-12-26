// node [--jitless] scripts/benchmark-active-pond-status.cjs
// Times the mobile active status map only. Setup, sync merging and parity checks are untimed.
require('./register-typescript.cjs');
const assert = require('node:assert/strict');
const { createActivePondStatusReader } = require('../app/components/enterprise/activePondStatus.ts');
const { getEnterprisePondStatus } = require('../shared/enterpriseBlocks.ts');
const { buildActiveEnterprisePondStatusMap } = require('../shared/enterpriseCycleStatus.ts');
const { mergeIncrementalCollectionWithDiff } = require('../shared/incrementalSync.ts');
const { applyPendingPondChanges } = require('../shared/offlineWorkspace.ts');

const start = Date.parse('2026-12-25T05:00:00Z');
const zone = 'Asia/Jakarta';
const date = days => new Date(start - days * 86400000).toISOString().slice(0, 10);
const days = 90;
function fixture(count, timed) {
  return Array.from({ length: count }, (_, i) => {
    const id = 'pond-' + i;
    return {
      id, pondCycleId: id, cycleId: 'cycle', pondName: id, cycleStatus: 'active',
      pondArea: 2500, density: 40, initialPopulation: 100000 + i * 1000, initialWeight: 0.01,
      docStart: date(days), mortalityRecords: [],
      samplings: Array.from({ length: days }, (_, d) => ({
        id: id + '-' + d, date: date(days - d - 1), cycleId: 'cycle', pondCycleId: id,
        ...(d % 7 === 0 ? { mbw: 0.2 + d * 0.2 } : {}), mortality: d % 7 === 0 ? 10 : 0,
        doMorning: '5.5', doEvening: '5.8', phMorning: '7.8', phEvening: '8.0', transparency: '30',
        ...(timed ? { observedAtByField: { doMorning: date(days - d - 1) + 'T01:00:00Z' } } : {}),
        feedData: { totalDailyFeed: String(1 + d * 0.3), feedingResponse: 'normal', cycleId: 'cycle' },
      })),
    };
  });
}

function snapshot(ponds, scenario, step) {
  const edit = pond => ({
    ...pond, samplings: [...pond.samplings.slice(0, -1), {
      ...pond.samplings.at(-1), doMorning: step % 2 ? '1.2' : '5.5', doEvening: step % 2 ? '1.3' : '5.8',
    }],
  });
  if (scenario === 'cold') return ponds;
  if (scenario === 'all') return ponds.map(edit);
  if (scenario === 'reconnect') return structuredClone(ponds);
  if (scenario === 'offline') {
    const data = edit(ponds[0]).samplings.at(-1);
    return applyPendingPondChanges(ponds, [{
      type: 'sampling', action: 'update', pondId: ponds[0].id, samplingId: data.id, data,
    }]);
  }
  return mergeIncrementalCollectionWithDiff(ponds, [edit(ponds[0])]).items;
}

function bench(count, scenario, rounds = 5) {
  let ponds = fixture(count, scenario === 'timed');
  let calls;
  const makeReader = () => createActivePondStatusReader((...args) => {
    calls++;
    return getEnterprisePondStatus(...args);
  });
  let read = makeReader();
  const before = [], after = [];
  for (let step = 0; step <= rounds; step++) {
    ponds = snapshot(ponds, scenario, step);
    if (scenario === 'cold') read = makeReader();
    const now = new Date(start + step * 60000);
    calls = 0;
    const run = (fn, times) => {
      const t = performance.now();
      const result = fn();
      if (step) times.push(performance.now() - t);
      return result;
    };
    const baseline = () => run(() => buildActiveEnterprisePondStatusMap(
      ponds, pond => getEnterprisePondStatus(pond, zone, now),
    ), before);
    const optimized = () => run(() => read(ponds, zone, now).statusByPond, after);
    if (step % 2) assert.deepEqual(optimized(), baseline());
    else assert.deepEqual(baseline(), optimized());
    const full = !step || ['cold', 'all', 'reconnect'].includes(scenario);
    assert.equal(calls, full ? count : 1);
  }
  const median = times => times.sort((a, b) => a - b)[rounds >> 1];
  const a = median(before), b = median(after);
  console.log(count, scenario, calls, a.toFixed(2), b.toFixed(2), (a / b).toFixed(2));
}

console.log('ponds scenario callsAfter medianBeforeMs medianAfterMs speedup');
bench(1, 'edit', 21);
bench(50, 'edit');
bench(200, 'edit');
if (!process.execArgv.includes('--jitless')) {
  for (const scenario of ['timed', 'cold', 'all', 'offline', 'reconnect']) bench(200, scenario);
  bench(500, 'edit', 3);
}
