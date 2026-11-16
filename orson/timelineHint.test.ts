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
