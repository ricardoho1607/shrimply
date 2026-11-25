'use strict';
require('../scripts/register-typescript.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const {buildOrsonAnalysis} = require('./pipeline.ts');
const {parseOrsonMessageBlocks} = require('./messageBlocks.ts');
const {buildOrsonRequestPrompt, estimateOrsonPromptTokens, ORSON_PROMPT_TOKEN_BUDGET} = require('./promptBuilder.ts');
const base = require('./fixtures/diagnosticEvaluation.cjs').find(item => item.id === '09');
const farm = count => Array.from({length:count},(_,i) => {
  const p = structuredClone(base.ponds[0]); p.id = `p-${i}`; p.pondName = `Scale ${i+1}`;
  p.samplings.filter(r=>r.date==='2026-09-03' && typeof r.phMorning==='number').forEach(r=>{r.phMorning=7+i/1000;r.phEvening=8+i/1000;});
  return p;
});
const analyze = (ponds,question,history=[]) => buildOrsonAnalysis(ponds,question,new Date(base.asOf),null,undefined,'Asia/Jakarta',history).promptPackage;

test('Indonesian starter and short follow-ups keep farm scope and both sides of the conversation', () => {
  const ponds = farm(2);
  const starter = 'Apa yang perlu saya periksa di tambak hari ini berdasarkan catatan kolam terakhir?';
  const first = analyze(ponds, starter);
  assert.equal(first.questionFocus.route, 'farm_analysis');
  const where = analyze(ponds, 'Mana?', [{ role: 'user', text: starter }]);
  assert.equal(where.questionFocus.route, 'farm_analysis');
  assert.match(where.context, /ORSON RECENT CONVERSATION:/);
  assert.match(where.context, /berdasarkan catatan kolam terakhir/);

  const readings = 'Tampilkan catatan kualitas air terbaru beserta tanggalnya.';
  const lookup = analyze(ponds, readings);
  assert.equal(lookup.questionFocus.route, 'farm_analysis');
  assert.equal(lookup.questionFocus.intent, 'water_quality');
  const history = [
    { role: 'user', text: readings },
    { role: 'model', text: 'Kolam mana yang ingin Anda lihat?' },
  ];
  const all = analyze(ponds, 'Semua.', history);
  assert.equal(all.questionFocus.route, 'farm_analysis');
  assert.equal(all.questionFocus.intent, 'water_quality');
  assert.match(all.context, /"requested_pond_count":2/);
  assert.match(all.context, /Kolam mana yang ingin Anda lihat/);
  const again = analyze(ponds, 'Mana?', [...history, { role: 'user', text: 'Semua.' }]);
  assert.equal(again.questionFocus.route, 'farm_analysis');
  assert.equal(again.questionFocus.intent, 'water_quality');
});

for (const count of [10,100]) {
  test(`${count}-pond farm overview fits without pretending detailed histories are present`, () => {
    const p=analyze(farm(count),'How is my farm today?');
    const prompt=buildOrsonRequestPrompt(p.context,p.userMessage);
    assert.ok(estimateOrsonPromptTokens(prompt)<=ORSON_PROMPT_TOKEN_BUDGET);
    assert.match(p.context,new RegExp(`"active_pond_count":${count}`));
    assert.match(p.context,/summary_only/);
    assert.doesNotMatch(p.context,/"detailed_history_included":true/);
  });
  test(`${count}-pond dated pH lookup includes every requested pond with its own readings`, () => {
    const p=analyze(farm(count).reverse(),'Show pH for all ponds yesterday.');
    assert.ok(p.exactRecordAnswer,'uses saved values without a model');
    const [table] = parseOrsonMessageBlocks(p.exactRecordAnswer);
    assert.deepEqual(table.headers, ['Pond', 'Date', 'Morning pH', 'Evening pH']);
    assert.deepEqual(table.rows, Array.from({ length: count }, (_, i) => [`Scale ${i+1}`, '2026-09-03', String(7+i/1000), String(8+i/1000)]));
  });
}

test('explicit multi-pond lookup overrides an older single-pond follow-up and includes only the requested ponds', () => {
  const p=analyze(farm(12),'Show morning pH for Scale 2 and Scale 12 yesterday.',[
    {role:'user',text:'What was oxygen in Scale 1 yesterday?'},{role:'model',text:'Recorded oxygen.'},
  ]);
  const [table] = parseOrsonMessageBlocks(p.exactRecordAnswer);
  assert.deepEqual(table.rows.map(row => row[0]), ['Scale 2', 'Scale 12']);
  assert.deepEqual(table.headers, ['Pond', 'Date', 'Morning pH']);
});

test('an all-pond lookup cannot silently reuse the previous pond', () => {
  const p=analyze(farm(12),'And show pH for all ponds yesterday.',[
    {role:'user',text:'What was oxygen in Scale 1 yesterday?'},{role:'model',text:'Recorded oxygen.'},
  ]);
  assert.equal(parseOrsonMessageBlocks(p.exactRecordAnswer)[0].rows.length, 12);
});

test('multi-pond estimates and absent feed are never relabelled as recorded daily feed', () => {
  const ponds=farm(3);
  for(const [i,p] of ponds.entries()) p.samplings=p.samplings.filter(r=>r.date!=='2026-09-03');
  ponds[0].samplings.push({id:'zero',date:'2026-09-03',feedData:{totalDailyFeed:0}});
  ponds[1].samplings.push({id:'estimate',date:'2026-09-03',feed:20,mbw:13});
  const p=analyze(ponds,'Show recorded feed for all ponds yesterday.');
  const [table] = parseOrsonMessageBlocks(p.exactRecordAnswer);
  assert.equal(table.headers[2], 'Recorded feed (kg)');
  assert.deepEqual(table.rows.map(row => row[2]), ['0', 'Not recorded', 'Not recorded']);
});

test('named multi-pond diagnostic fits as summaries with clear missing-history limits', () => {
  const p=analyze(farm(12),'Compare oxygen and growth in Scale 1 and Scale 12.');
  assert.ok(estimateOrsonPromptTokens(buildOrsonRequestPrompt(p.context,p.userMessage))<=ORSON_PROMPT_TOKEN_BUDGET);
  assert.match(p.context,/Scale 12/);assert.match(p.context,/summary_only/);
});

test('a damaged mortality entry is skipped without losing a valid observation', () => {
  const ponds=farm(1);
  ponds[0].mortalityRecords=[null,{}, {id:'recovered',date:'2026-09-03',observationType:'observed_recovered',count:3}];
  const p=analyze(ponds,'Why is oxygen low in Scale 1?');
  assert.match(p.context,/"mortality_observed_recovered":3/);
});

test('a comparison follow-up stays on the named pair when other ponds are present', () => {
  const p=analyze(farm(12),'Why?',[
    {role:'user',text:'Compare oxygen in Scale 2 and Scale 12.'},{role:'model',text:'Their saved readings differ.'},
  ]);
  const rows=JSON.parse(p.context.split('ORSON FARM OVERVIEW:\n')[1]).ponds;
  assert.deepEqual(rows.map(row=>row.pond).sort(),['Scale 12','Scale 2']);
});

test('an overview uses current report severity and keeps historical alerts separate', () => {
  const a=buildOrsonAnalysis(farm(2),'How is my farm today?',new Date('2026-09-15T02:00:00Z'),null,undefined,'Asia/Jakarta');
  const overview=JSON.parse(a.promptPackage.context.split('ORSON FARM OVERVIEW:\n')[1]);
  for(const row of overview.ponds) assert.equal(row.risk_level,a.reports.find(report=>report.pondName===row.pond).overallSeverity);
  assert.ok(overview.ponds.some(row=>row.findings.some(finding=>finding.historical)));
  assert.match(a.promptPackage.context,/Use a compact Markdown table/);
});

test('a rule warning cannot label possible consequences as confirmed observations', () => {
  const a=buildOrsonAnalysis(farm(1),'How is my farm today?',new Date(base.asOf),null,undefined,'Asia/Jakarta');
  const warning=a.reports[0].findings.find(f=>f.id==='cross_parameter_risk');
  assert.ok(warning);
  assert.match(warning.summary,/Possible consequences, not confirmed observations/);
});

test('reusing cached metrics later cannot keep expired measurements marked current', () => {
  const {analyzePondRisks}=require('./riskEngine.ts');
  const a=buildOrsonAnalysis(farm(1),'Why is oxygen low in Scale 1?',new Date(base.asOf),null,undefined,'Asia/Jakarta');
  const later=analyzePondRisks(a.metrics[0],new Date('2026-09-25T02:00:00Z'));
  assert.notEqual(later.overallSeverity,'critical');assert.notEqual(later.overallSeverity,'warning');
  assert.ok(later.findings.filter(f=>f.id!=='missing_data').every(f=>f.isHistorical || f.status==='historical'));
});

test('sorted risk reports stay attached to their own pond readings', () => {
  const ponds=farm(3);
  ponds.forEach((pond,index)=>pond.samplings.forEach(record=>{
    if(typeof record.doMorning==='number') {record.doMorning=[6,2.5,4.2][index];record.doEvening=[6.4,2.8,4.6][index];}
  }));
  const a=buildOrsonAnalysis(ponds,'How is my farm today?',new Date(base.asOf),null,undefined,'Asia/Jakarta');
  assert.notEqual(a.reports[0].pondId,a.metrics[0].pondId,'risk sorting differs from input order');
  const rows=JSON.parse(a.promptPackage.context.split('ORSON FARM OVERVIEW:\n')[1]).ponds;
  for(const row of rows) assert.equal(row.risk_level,a.reports.find(report=>report.pondName===row.pond).overallSeverity,row.pond);
  const single=analyze(ponds,'Why is oxygen low in Scale 1?');
  assert.doesNotMatch(single.context,/Latest DO minimum is 2\.5 mg\/L/);
});
