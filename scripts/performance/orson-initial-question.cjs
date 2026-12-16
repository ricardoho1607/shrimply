// No SDK, live data, I/O or paid request. Compare initial request prep with the
// same synthetic pond records, fixed date, and exact callable JSON envelope.
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
require('../register-typescript.cjs');
const { buildOrsonAnalysis } = require('../../orson/pipeline.ts');
const { buildOrsonRequestPrompt, isInitialOrsonMetricDefinition } = require('../../orson/promptBuilder.ts');

const now = new Date('2026-10-28T05:00:00Z');
const ponds = Array.from({ length: 24 }, (_, index) => ({
  id: 'pond-' + index, pondName: 'Pond ' + (index + 1), pondArea: 2500, docStart: '2026-08-01', cycleStatus: 'active',
  initialPopulation: 100000 + index * 1000, initialWeight: 0.01,
  samplings: Array.from({ length: 80 }, (_, day) => ({
    id: 'sample-' + day, date: new Date(Date.UTC(2026, 7, day + 1, 5)).toISOString(),
    mbw: 0.2 + day * 0.2, mortality: day % 7 === 0 ? 10 : 0, phMorning: '7.8', phEvening: '8.0',
    doMorning: '5.5', doEvening: '5.8', transparency: '30',
    feedData: { totalDailyFeed: String(1 + day * 0.3), feedingResponse: 'normal' },
  })),
  mortalityRecords: [],
}));
const question = 'What is FCR in shrimp farming?';

function prepare(before) {
  const selected = !before && isInitialOrsonMetricDefinition(question, ponds) ? [] : ponds;
  const { promptPackage } = buildOrsonAnalysis(selected, question, now, null, null, 'Asia/Jakarta');
  const { context, userMessage, systemInstruction, questionFocus, cacheKey } = promptPackage;
  const body = JSON.stringify({ data: {
    companyId: 'synthetic-farm', agentVersion: 1, agentOperationIds: [],
    ...(before || questionFocus.analysisMode !== 'standard' ? { systemInstruction } : {}),
    prompt: buildOrsonRequestPrompt(context, userMessage),
    userMessage, questionRoute: questionFocus.route, mode: questionFocus.analysisMode, aiFunction: 'chat',
  } });
  return { body, cacheKey };
}

const samples = { baseline: [], optimized: [] };
let baseline, optimized;
for (let iteration = 0; iteration < 24; iteration++) {
  for (const before of iteration % 2 ? [false, true] : [true, false]) {
    const start = performance.now();
    const result = prepare(before);
    if (iteration >= 4) samples[before ? 'baseline' : 'optimized'].push(performance.now() - start);
    if (before) baseline = result; else optimized = result;
  }
}
const parsedBaseline = JSON.parse(baseline.body);
const parsedOptimized = JSON.parse(optimized.body);
assert.equal(typeof parsedBaseline.data.systemInstruction, 'string');
delete parsedBaseline.data.systemInstruction;
assert.deepEqual(parsedBaseline, parsedOptimized);
assert.equal(baseline.cacheKey, optimized.cacheKey);

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return +(0.5 * (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1])).toFixed(3);
};
console.log(JSON.stringify({
  fixture: 'Synthetic 24 ponds × 80 daily records, one initial Standard FCR definition',
  method: 'Alternating prep + serialization, 4 warm-ups and 20 measured samples per variant',
  node: process.version,
  medianPreparationMs: Object.fromEntries(Object.entries(samples).map(([name, values]) => [name, median(values)])),
  requestBodyBytes: { baseline: Buffer.byteLength(baseline.body), optimized: Buffer.byteLength(optimized.body) },
  identicalExceptLegacyInstruction: true,
  identicalCacheKey: true,
  excluded: 'No calibration fetch, disk/cache I/O, TLS, network, model, render or end-to-end timing',
}, null, 2));
