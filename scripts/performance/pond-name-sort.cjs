// Run with Node from this checkout. Optionally pass another checkout's root to time its code.
require('../register-typescript.cjs');
const path = require('node:path');
const root = path.resolve(process.argv[2] ?? path.join(__dirname, '../..'));
const { groupEnterprisePonds } = require(path.join(root, 'shared/enterprisePondRows.ts'));
const { createFarmStartupPreview } = require(path.join(root, 'shared/farmStartupPreview.ts'));

function medianMs(run) {
  run();
  run();
  const samples = Array.from({ length: 9 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  });
  return Number(samples.sort((a, b) => a - b)[4].toFixed(4));
}

const blocks = Array.from({ length: 5 }, (_, i) => ({ id: 'b' + i }));
const cycles = [{ id: 'a' }];
let seed = 123;
console.log(process.version, process.execArgv, new Intl.Collator().resolvedOptions().locale, root);
for (const count of [10, 100, 500, 2000, 10000]) {
  const grouped = Array.from({ length: count }, (_, i) => ({
    id: String(i), pondName: 'Pond ' + (i * 197 % count + 1), cycleId: 'a', blockId: 'b' + (i % 5),
  }));
  const active = Array.from({ length: count }, (_, i) => ({
    id: 'p' + i, pondName: ['Pond ', 'Á ', 'B ', '池塘 '][i % 4] + i,
    pondArea: 100, cycleStatus: 'active', samplings: [], dailyFeedRecords: [],
  }));
  for (let i = count - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [active[i], active[j]] = [active[j], active[i]];
  }
  console.log({
    count,
    groupMs: medianMs(() => groupEnterprisePonds(grouped, blocks, cycles)),
    previewMs: medianMs(() => createFarmStartupPreview('u', 'c', active, 1)),
  });
}
