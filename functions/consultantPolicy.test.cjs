const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./consultantPolicy');
const { consultantIssues, consultantOverdue } = require('../shared/consultants.ts');
const { consultantCsv } = require('../shared/consultantExport.ts');
const { isUserOnboardingComplete, getSetupDestination } = require('../shared/onboarding.ts');
const { getDefaultPermissions } = require('../shared/permissions.ts');
const now = Date.parse('2026-10-27T01:00:00Z');
test('consultant setup is independent of staff company membership and grants no staff powers', () => {
  assert.equal(getSetupDestination('consultant'), 'consultant');
  assert.equal(isUserOnboardingComplete({ role: 'consultant', hasCompletedSetup: true }), true);
  assert.equal(Object.values(getDefaultPermissions('consultant')).some(Boolean), false);
  assert.equal(isUserOnboardingComplete({ role: 'technician', hasCompletedSetup: true }), false);
});
test('scope validation rejects traversal, empty selections, oversized scopes and coerced booleans', () => {
  for (const value of [{ allPonds: false, pondIds: [] }, { allPonds: 'true', pondIds: [] }, { allPonds: false, pondIds: ['a/b'] }, { allPonds: false, pondIds: Array(201).fill('p') }]) assert.throws(() => P.scope(value));
  assert.deepEqual(P.scope({ allPonds: false, pondIds: ['p', 'p'] }), { allPonds: false, pondIds: ['p'] });
  assert.equal(P.allowsPond({ status: 'revoked', allPonds: true }, 'p'), false);
});
test('blank records remain missing while explicit fasting preserves a genuine zero', () => {
  const pond = { samplings: [{ date: '2026-10-27', mbw: 0, feed: 0, phMorning: '8' }] };
  const summary = P.summarizePond('c', 'p', pond, 'Asia/Jakarta', now);
  assert.deepEqual(summary.feed, { value: null, date: null });
  assert.equal(summary.weight.value, null);
  assert.equal(summary.biomass, null);
  assert.equal(consultantOverdue(summary), true);
  assert.equal(P.historyRecord({ date: '2026-10-27', feedEntryStatus: 'fasted', feed: 0 }, {}).feed, 0);
  assert.equal(P.historyRecord({ date: '2026-10-27', feedData: { totalDailyFeed: '0' } }, {}).feed, 0);
});
test('summaries exclude private fields, future records and other cycles', () => {
  const pond = { pondName: 'P', cycleId: 'new', docStart: '2026-10-01', cost: 90000, supplier: 'secret', samplings: [
    { date: '2026-10-26', cycleId: 'new', mbw: 12, feed: 9, doMorning: 3, doEvening: 6, notes: 'secret' },
    { date: '2026-10-27', cycleId: 'old', mbw: 80 }, { date: '2026-10-28', mbw: 99 },
  ] };
  const summary = P.summarizePond('c', 'p', pond, 'Asia/Jakarta', now);
  assert.equal(summary.weight.value, 12);
  assert.equal(summary.oxygen.value, 3);
  assert.equal(JSON.stringify(summary).includes('secret'), false);
  assert.equal('cost' in summary, false);
  summary.targets = { oxygenMin: 4, phMin: null, phMax: null, overdueDays: 1 };
  assert.deepEqual(consultantIssues(summary), ['Oxygen below farm target']);
  summary.farmDate = '2026-10-30';
  assert.deepEqual(consultantIssues(summary), []);
  assert.equal(consultantOverdue(summary), true);
});
test('invalid targets and impossible dates are rejected', () => {
  for (const value of [{ phMin: 9, phMax: 8 }, { overdueDays: null }, { overdueDays: 1.5 }, { oxygenMin: 50 }]) assert.throws(() => P.targets(value));
  assert.equal(P.validDate('2026-02-30'), false);
  assert.equal(P.validDate('2026-02-28'), true);
});
test('CSV contains scope attribution and escapes spreadsheet formulas', () => {
  const output = consultantCsv('=HYPERLINK("bad")', { pond: { name: '+evil' }, history: [{ date: '2026-10-27', cultureDay: 5, weight: 10, feed: null, oxygen: 4, ph: 8, temperature: 29, salinity: 20, feedingResponse: 'normal' }] });
  assert.ok(output.includes("'=HYPERLINK"));
  assert.ok(output.includes("'+evil"));
  assert.ok(output.includes('Company'));
});


test('sparse same-day rows combine water and growth without turning blank input into zero', () => {
  for (const v of [' ', [], {}, true, null]) assert.equal(P.number(v), null);
  assert.equal(P.number('0'), 0);
  const rows = P.buildHistory({ samplings: [
    { date: '2026-10-27', mbw: 12 },
    { date: '2026-10-27', doMorning: 4, phMorning: 8 },
  ] }, 'UTC', '2026-10-27');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].weight, 12);
  assert.equal(rows[0].oxygen, 4);
  assert.equal(rows[0].feed, null);
});

test('block groups keep same-name blocks separate and exclude ended ponds', () => {
  const { consultantBlocks, overdueReadings } = require('../shared/consultants.ts');
  const p = P.summarizePond('a','p',{blockId:'1',blockName:'East',samplings:[{date:'2026-10-27',temperatureMorning:29,temperatureEvening:31,doMorning:5}]},'UTC',now);
  assert.equal(p.temperature.value,31);
  assert.deepEqual(overdueReadings(p),['pH','feed']);
  const groups = consultantBlocks([p, {...p,blockKey:'id:2'}, {...p,active:false}, {...p,blockKey:null,blockName:null}]);
  assert.deepEqual(groups.map(g=>g.key),['id:1','id:2',null]);
  assert.equal(groups[0].ponds.length,1);
  const result = P.blockEvidence(Array(35).fill(p),p.targets);
  assert.equal(result.attention.length,30);
  assert.equal(result.omittedFlaggedPonds,5);
  assert.equal(result.overduePonds,35);
  assert.equal(result.needReview,0);
});
