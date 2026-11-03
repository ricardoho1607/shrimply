const test = require('node:test');
const assert = require('node:assert/strict');
require('../scripts/register-typescript.cjs');
const { calculatePondMetricsWithHarvest } = require('./pondCalculations.ts');

test('a pond calculation reuses its growth timeline and does not repeatedly format dates during sorting', () => {
  const pond = { docStart: '2026-08-01', initialPopulation: 100000, initialWeight: 0.01, cycleId: 'cycle-1',
    samplings: Array.from({ length: 80 }, (_, day) => ({ id: `sample-${day}`, date: new Date(Date.UTC(2026, 7, day + 1, 5)).toISOString(),
      mbw: 0.2 + day * 0.2, mortality: 0,
      feedData: { totalDailyFeed: String(1 + day * 0.3), feedingResponse: 'normal', cycleId: 'cycle-1' } })), mortalityRecords: [] };
  const original = Intl.DateTimeFormat.prototype.formatToParts;
  let conversions = 0, result;
  Intl.DateTimeFormat.prototype.formatToParts = function (...args) { conversions++; return original.apply(this, args); };
  try { result = calculatePondMetricsWithHarvest(pond, 'Asia/Jakarta', { now: new Date('2026-10-28T05:00:00Z'), currentDateKey: '2026-10-28' }); }
  finally { Intl.DateTimeFormat.prototype.formatToParts = original; }
  // Work budget rather than a machine-dependent millisecond threshold. The
  // previous implementation required 721 conversions for the same 80 records.
  assert.ok(conversions <= 500, `${conversions} date conversions for 80 records`);
  assert.ok(Math.abs(result.adg - 0.2) < 1e-10);
  assert.ok(Math.abs(result.totalFeedConsumed - 1028) < 1e-10);
  assert.equal(result.latestValidMbwSampling, pond.samplings[79]);
  assert.equal(pond.samplings.length, 80);
});
