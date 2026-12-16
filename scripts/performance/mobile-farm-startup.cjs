const { performance } = require('node:perf_hooks');
require('../register-typescript.cjs');
const { createFarmCacheSnapshot, parseFarmCacheSnapshot, getFarmCacheKey, getFarmStartupPreviewKey } = require('../../shared/farmCache.ts');
const { createFarmStartupPreview, parseFarmStartupPreview } = require('../../shared/farmStartupPreview.ts');
const { encryptStorageValue, decryptStorageValue } = require('../../shared/protectedStorage.ts');

const userId = 'perf-owner', companyId = 'perf-farm', now = Date.now();
const key = new Uint8Array(32).fill(7); // Synthetic fixture only.
const rawKey = getFarmCacheKey(userId, companyId);
const previewKey = getFarmStartupPreviewKey(userId, companyId);
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const measure = fn => { const start = performance.now(); fn(); return performance.now() - start; };

function compare(pondCount, days) {
  const ponds = Array.from({ length: pondCount }, (_, p) => ({
    id: 'pond-' + p, pondName: 'Pond ' + (p + 1), pondArea: 2500, cycleId: 'cycle-1',
    initialPopulation: 100000 + p * 1000, density: 40, cycleStatus: 'active', docStart: '2026-08-01',
    samplings: Array.from({ length: days }, (_, d) => ({
      id: 'sample-' + d, date: new Date(Date.UTC(2026, 7, d + 1, 5)).toISOString(),
      mbw: 0.2 + d * 0.2, mortality: d % 7 === 0 ? 10 : 0, phMorning: '7.8', phEvening: '8.0',
      doMorning: '5.5', doEvening: '5.8', transparency: '30',
      feedData: { totalDailyFeed: String(1 + d * 0.3), feedingResponse: 'normal', cycleId: 'cycle-1' },
    })),
    mortalityRecords: [],
  }));
  const full = createFarmCacheSnapshot(userId, companyId, {
    ponds, physicalPonds: [], cycles: [], harvestRecords: [],
  }, { cachedAt: now });
  const preview = createFarmStartupPreview(userId, companyId, ponds, now);
  const protectedFull = encryptStorageValue(JSON.stringify(full), key, new Uint8Array(24).fill(1), rawKey);
  const protectedPreview = encryptStorageValue(JSON.stringify(preview), key, new Uint8Array(24).fill(2), previewKey);
  const before = () => {
    const decoded = parseFarmCacheSnapshot(decryptStorageValue(protectedFull, key, rawKey), userId, companyId);
    if (decoded?.data.ponds.length !== pondCount) throw Error('Full farm did not round trip.');
  };
  const after = () => {
    const decoded = parseFarmStartupPreview(decryptStorageValue(protectedPreview, key, previewKey), userId, companyId, now);
    if (decoded?.activePondCount !== pondCount || decoded.ponds[0]?.name !== ponds[0].pondName) throw Error('Preview did not round trip.');
  };
  const fullSamples = [], previewSamples = [];
  for (let i = 0; i < 35; i++) {
    const fullMs = i % 2 ? undefined : measure(before);
    const previewMs = measure(after);
    const result = fullMs ?? measure(before);
    if (i >= 5) { fullSamples.push(result); previewSamples.push(previewMs); }
  }
  return {
    pondCount, days, previewRows: preview.ponds.length,
    fullProtectedBytes: Buffer.byteLength(protectedFull), previewProtectedBytes: Buffer.byteLength(protectedPreview),
    fullMedianDecodeMs: +median(fullSamples).toFixed(4), previewMedianDecodeMs: +median(previewSamples).toFixed(4),
  };
}

console.log(JSON.stringify({
  method: 'Decrypt and parse existing full cache vs bounded startup preview, 30 warm samples after 5 warm-ups. No storage I/O, device rendering, profile resolution, or networking.',
  node: process.version,
  results: [compare(6, 40), compare(24, 80), compare(120, 120)],
}, null, 2));
