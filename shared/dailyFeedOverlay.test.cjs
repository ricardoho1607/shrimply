const test = require('node:test');
const assert = require('node:assert/strict');
require('../scripts/register-typescript.cjs');
const { applyOfflineMutationToCollection } = require('./offlineWorkspace.ts');
const { overlayDailyFeedIntents } = require('./dailyFeedTransaction.ts');
const intent = { pondId:'p', date:'2026-09-11', previousFeedIds:['f'], allocations:[{ inventoryFeedId:'f', quantityKg:20 }] };
const mutation = { id:'op', dailyFeed:intent };
test('pending feed overlay reconciles a refreshed stock instead of applying a stale delta', () => {
 const original = [{id:'f', totalStock:100, totalCost:200, usageHistory:[]}];
 const first = applyOfflineMutationToCollection(original, mutation);
 assert.equal(first[0].totalStock, 80);
 assert.equal(applyOfflineMutationToCollection(first, mutation)[0].totalStock, 80);
 const otherDevice = [{...first[0], usageHistory:first[0].usageHistory.map(row=>({...row,id:'other:f'}))}];
 assert.equal(applyOfflineMutationToCollection(otherDevice, mutation)[0].totalStock,80);
});
test('pending desired feed survives a server pond refresh without changing biological sampling', () => {
 const sample = {id:'sample',date:intent.date,mbw:10,feed:5};
 const result = overlayDailyFeedIntents([{id:'p',samplings:[sample]}],[intent]);
 assert.deepEqual(result[0].samplings[0],sample);
 assert.equal(result[0].samplings[1].feedData.totalDailyFeed,'20.00');
 assert.equal(overlayDailyFeedIntents(result,[intent])[0].samplings.length,2);
});

test('reconnect and retry replay each duplicate pond independently without editing stale snapshots', () => {
  const row = { date: intent.date, feedData: { totalDailyFeed: '1.00' } };
  const baseline = { ...row, id: 'baseline', isBaselineEstimate: true };
  const onboarding = { ...row, id: 'start', source: 'midcycle_onboarding' };
  const eligible = { ...row, id: 'first', mbw: 7 };
  const second = { ...row, id: 'second' };
  const stale = [
    { id: 'p', samplings: [baseline, onboarding, eligible, second] },
    { id: 'q', samplings: [] },
    { id: 'p', samplings: [baseline] },
  ];
  const next = { ...intent, date: '2026-09-12' };
  const revised = { ...intent, allocations: [], feedingResponse: 'poor' };
  const queue = [intent, { ...intent, pondId: 'missing' }, next, revised];
  const original = structuredClone({ stale, queue });
  assert.equal(overlayDailyFeedIntents(stale, []), stale);
  const result = overlayDailyFeedIntents(stale, queue);
  assert.equal(result[1], stale[1]);
  assert.notEqual(result[0].samplings, stale[0].samplings);
  assert.notEqual(result[0].samplings, result[2].samplings);
  const cleared = { totalDailyFeed: '0.00', feedAllocations: [], inventoryFeedId: null, feedingResponse: 'poor' };
  assert.deepEqual(result[0].samplings[2], { ...eligible, feedData: cleared });
  for (const index of [0, 1, 3]) assert.equal(result[0].samplings[index], stale[0].samplings[index]);
  assert.deepEqual(result[2].samplings.map(sample => sample.id), ['baseline', 'feed-' + intent.date, 'feed-' + next.date]);
  assert.deepEqual(result[2].samplings[1].feedData, cleared);
  assert.equal(result[0].samplings[4].feedData.totalDailyFeed, '20.00');
  assert.deepEqual(overlayDailyFeedIntents(result, queue), result);
  assert.deepEqual(overlayDailyFeedIntents(stale, queue), result);
  assert.deepEqual({ stale, queue }, original);
});

test('batched replay matches applying interleaved edits one at a time', () => {
  let seed = 12345;
  const pick = n => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % n;
  for (let trial = 0; trial < 100; trial++) {
    const ponds = Array.from({ length: pick(12) }, () => ({
      id: 'p' + pick(5),
      samplings: Array.from({ length: pick(8) }, (_, i) => ({
        id: 's' + i, date: 'day' + pick(4), feedData: pick(2) ? {} : undefined,
        isBaselineEstimate: pick(5) === 0, source: pick(5) ? undefined : 'midcycle_onboarding',
      })),
    }));
    const queue = Array.from({ length: pick(30) }, () => ({
      ...intent, pondId: 'p' + pick(6), date: 'day' + pick(5),
      allocations: Array.from({ length: pick(3) }, (_, i) => ({ inventoryFeedId: 'f' + i, quantityKg: pick(100) / 3 })),
    }));
    const expected = queue.reduce((state, edit) => overlayDailyFeedIntents(state, [edit]), ponds);
    assert.deepEqual(overlayDailyFeedIntents(ponds, queue), expected, 'trial ' + trial);
  }
});
