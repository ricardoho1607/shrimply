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

test('consultant warnings match visible pond warnings and show concurrent lab alerts without report contents', () => {
  const {getEnterprisePondStatus, visiblePondAlerts} = require('./shared/orsonDomain/enterpriseBlocks');
  const {consultantAlerts, pondBadges, reviewCount} = require('../shared/consultants.ts');
  const date = '2026-10-27';
  const water = {reportType:'water_quality', sampleDate:date, status:'warning', labReportId:'private-id',
    mainIssue:'private-text', recommendations:['private-instructions'], metrics:{waterQuality:{date,tanMgL:1.2}}};
  const pond = {id:'p', blockId:'north', initialPopulation:10000, docStart:'2026-10-01', pondName:'Pond 1',
    samplings:[{date, doMorning:3, phMorning:7, phEvening:8.8, temperatureMorning:34,
      feedData:{totalDailyFeed:'12', feedingResponse:'weak'}}],
    mortalityRecords:[{date,count:120}], latestLabStatus:{...water,byType:{water_quality:water,
      plankton:{reportType:'plankton',sampleDate:date,status:'critical'}}}};
  const status = getEnterprisePondStatus(pond,'UTC',new Date(now));
  const summary = P.summarizePond('c','p',pond,'UTC',now);
  summary.targets = P.targets({oxygenMin:4,phMin:7.5});
  const alerts = consultantAlerts(summary);
  assert.deepEqual(new Set(alerts.map(a=>a.code)),new Set([...visiblePondAlerts(status.warnings),...status.performance].map(a=>a.code)));
  assert.ok(alerts.some(a=>a.code==='mortality' && a.severity==='critical'));
  assert.ok(alerts.every(a=>a.action));
  assert.deepEqual(alerts.filter(a=>a.code==='lab_report_risk').map(a=>a.title),['Plankton lab','Water quality lab']);
  assert.ok(pondBadges(summary).visible.some(a=>a.title==='Plankton lab'));
  assert.equal(reviewCount([summary]),1);
  assert.doesNotMatch(JSON.stringify([summary,P.blockEvidence([summary],summary.targets)]),/private-/);
});

test('lab report dates and cycle restrict warnings and actions even when another type is fresh', () => {
  const {blockActions} = require('./shared/consultantReview');
  const report = {reportType:'water_quality',sampleDate:'2026-10-27',status:'critical',cycleId:'new'};
  const pond = {blockId:'north',cycleId:'new',samplings:[{date:'2026-10-27',doMorning:6,phMorning:8,feed:10}]};
  const summarize = (latestLabStatus, cycleStatus='active')=>P.summarizePond('c','p',{...pond,latestLabStatus,cycleStatus},'UTC',now);
  for (const changes of [{cycleId:'old'},{sampleDate:'2026-10-19'},{sampleDate:'2026-10-28'},{status:'watch'},{status:'good'}]) {
    assert.deepEqual(consultantIssues(summarize({...report,...changes})),[]);
  }
  const closed = summarize(report,'ended');
  assert.deepEqual(blockActions([closed],closed.targets),[]);
  const summary = summarize({...report,byType:{plankton:{...report,sampleDate:'2026-10-17',reportType:'plankton'}}});
  assert.deepEqual(consultantIssues(summary),['Water quality lab']);
  const group = blockActions([summary,{...summary,name:'Second'}],summary.targets);
  assert.equal(group.length,1);
  assert.deepEqual(group[0].ponds,['p','Second']);
  assert.equal(group[0].severity,'critical');
  assert.match(group[0].action,/water quality lab/);
});

test('block actions include every affected pond beyond the model sample and separate record checks', () => {
  const {blockActions} = require('./shared/consultantReview');
  const p = P.summarizePond('a','p',{blockId:'1',samplings:[{date:'2026-10-27',doMorning:3}]},'UTC',now);
  const ponds = Array.from({length:35},(_,i)=>({...p,name:'Pond '+i}));
  const actions = blockActions(ponds,p.targets);
  assert.equal(actions[0].severity,'critical');
  assert.equal(actions[0].ponds.length,35);
  assert.equal(actions.at(-1).severity,'records');
  assert.match(actions.at(-1).action,/pH, feed/);
});

test('lab comparisons use the preceding date of the same type and preserve units, precision and zero',()=>{
  const {labComparison,labUnit,labValue,labDate}=require('../shared/consultantLabs.ts');
  const reading={key:'nh3',unit:'mg/L',basis:'NH3',value:0.006};
  const first={type:'Water quality',sampleDate:'2026-10-27',readings:[reading]};
  const previous={...first,sampleDate:'2026-10-20',readings:[{...reading,value:0}]};
  const samples=[first,first,{...first,type:'Plankton',sampleDate:'2026-10-26'},previous];
  const comparison=labComparison(samples,0);
  assert.equal(comparison.previous,'2026-10-20');
  assert.equal(comparison.rows[0].prior,'0');
  assert.equal(labUnit(reading),'mg/L as NH3');
  assert.equal(labValue(reading.value),'0.006');
  assert.equal(labValue(24,'%'),'24%');
  assert.equal(labUnit({unit:'%',basis:''}),'');
  assert.equal(labDate(previous.sampleDate),'20 Oct 2026');
  for(const changed of [{basis:'N'},{unit:'µg/L'},{key:'nh4'}]) {
    assert.equal(labComparison([first,{...previous,readings:[{...reading,...changed}]}],0).rows[0].prior,null);
  }
  assert.equal(labComparison([first],0).previous,undefined);
});
