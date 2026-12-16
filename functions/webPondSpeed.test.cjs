'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { withFinalHarvestDates } = require('./shared/orsonDomain/harvestCalculations');
const { createProductionMemo, indexFinalHarvests } = require('./webPondSpeed');

test('final harvest index preserves legacy, duplicate, voided, moved and cross-cycle semantics', () => {
  const line = { pondId: 'p', pondCycleId: 'pc', harvestType: 'final' };
  const records = [
    { date: '2026-04-02', cycleId: 'c', ponds: [line, line] },
    { date: '2026-04-02', ponds: [{ ...line, pondCycleId: undefined }] },
    { date: '2026-04-01', cycleId: 'c2', ponds: [{ ...line, cycleId: 'c', pondId: 'legacy' }] },
    { date: '2026-04-04', cycleId: 'c2', ponds: [line] },
    { date: '2026-04-05', ponds: [{ ...line, pondCycleId: 'wrong' }] },
    { date: '2026-04-06', voided: true, ponds: [line] },
    { date: '2026-04-07', ponds: [{ ...line, harvestType: 'partial' }] },
    { ponds: [line] }, { date: '2026-04-03' },
  ];
  const ponds = [{ id: 'p', cycleId: 'c', pondCycleId: 'pc' }, { id: 'p' }, { id: 'legacy' }, { id: 'other' }];
  for (const input of [records, records.slice(1), records.map(record => ({ ...record, voided: true }))]) {
    const lookup = indexFinalHarvests(input);
    for (const pond of ponds) assert.deepEqual(lookup(pond), withFinalHarvestDates(pond, input));
  }
});

test('warm calculations reuse only matching source versions, farm days, member and final harvests', () => {
  const base = { companyId: 'farm', uid: 'farmer', pondId: 'p', version: { seconds: 7, nanoseconds: 2 },
    timeZone: 'Asia/Jakarta', date: '2026-12-17', operationalDate: '2026-12-16', finalHarvestDates: [] };
  for (const change of [{ uid: 'other' }, { companyId: 'other' }, { pondId: 'other' }, { date: '2026-12-18' },
    { operationalDate: '2026-12-17' }, { timeZone: 'Asia/Bangkok' }, { finalHarvestDates: ['2026-12-17'] },
    { version: { seconds: 7, nanoseconds: 3 } }, { version: undefined }]) {
    const memo = createProductionMemo();
    let calls = 0;
    const calculate = () => ++calls;
    assert.equal(memo(base, calculate), 1);
    assert.equal(memo({ ...base }, calculate), 1);
    assert.equal(memo({ ...base, ...change }, calculate), 2);
  }
  for (const config of [{ capacity: 0 }, { ttlMs: 0 }]) {
    const memo = createProductionMemo(config);
    assert.equal(memo(base, () => 1), 1);
    assert.equal(memo(base, () => 2), 2);
  }
});
