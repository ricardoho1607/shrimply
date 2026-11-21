import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOrsonTimelineHint } from './timelineHint.ts';
import { buildOrsonAnalysis } from './pipeline.ts';

test('only preloads a clearly named pond with a bounded history window and requested readings', () => {
  const question = 'For Benchmark A1, compare actual daily feed and morning dissolved oxygen for the seven days ending 2026-11-16. Look up saved values. Give the overall change and a short dated table.';
  const pond = { id: 'pond-a', pondName: 'Benchmark A1', docStart: '2026-09-28', samplings: [] };
  const focus = buildOrsonAnalysis([pond], question, new Date('2026-11-17T12:00:00Z')).promptPackage.questionFocus;
  const hint = buildOrsonTimelineHint(question, focus);
  assert.deepEqual(hint && { ...hint, fields: [...hint.fields].sort() }, {
    pondId: 'pond-a', days: 7, endDate: '2026-11-16', fields: ['doMorningMgL', 'feedKg'],
  });
  assert.equal(buildOrsonTimelineHint(question, { ...focus, analysisMode: 'pond_diagnostic' }), undefined);
  assert.equal(buildOrsonTimelineHint(question, { ...focus, comparedPondNames: ['Benchmark A1', 'B2'] }), undefined);
  assert.equal(buildOrsonTimelineHint('What is the current feed record?', focus), undefined);
});

test('calendar periods use server-side date resolution and rolling windows keep their exact length', () => {
  const pond = { id: 'pond-a', pondName: 'Benchmark A1', docStart: '2026-09-28', samplings: [] };
  const question = 'For Benchmark A1, list the daily feed for this month.';
  const analyze = (text: string) => buildOrsonAnalysis([pond], text, new Date('2026-11-21T00:00:00Z')).promptPackage.questionFocus;
  const hint = (text: string) => buildOrsonTimelineHint(text, analyze(text));
  const expected = { pondId: 'pond-a', fields: ['feedKg'] };
  assert.deepEqual(hint(question), { ...expected, period: 'this_month' });
  assert.deepEqual(hint('For Benchmark A1, list the daily feed for the past 2 weeks.'), { ...expected, days: 14 });
  assert.deepEqual(hint('For Benchmark A1, list the daily feed for the past 3 days.'), { ...expected, days: 3 });
  assert.equal(hint('List the last 8 feed entries for Benchmark A1.'), undefined);
  assert.equal(buildOrsonTimelineHint(question, { ...analyze(question), requestedDates: ['2026-11-20'] }), undefined);
  const reported = 'For Benchmark A1, the feed was 26 kg. Compare it with the past 3 days.';
  assert.equal(analyze(reported).containsUserReportedMeasurements, true);
  assert.equal(hint(reported), undefined);
});
