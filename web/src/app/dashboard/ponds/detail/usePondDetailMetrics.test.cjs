const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const calculations = require('../../../../../../shared/pondCalculations.ts');

const source = fs.readFileSync(path.join(__dirname, 'usePondDetailMetrics.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const hooks = {};
new Function('exports', 'require', compiled)(hooks, (id) => {
  // Skip the unrelated metrics and record list to isolate the history lookup.
  if (id === 'react') return { useMemo: () => undefined };
  if (id === '../../../../../../shared/pondCalculations') return calculations;
  throw new Error(id);
});
const render = (pond) => hooks.usePondDetailMetrics({ pond, copy: {} }).getSamplingMbwAtDate;

test('history uses the first positive sample on the newest eligible date', () => {
  const lookup = render({ samplings: Object.freeze([
    { date: '2026-01-02', abw: '3' },
    { date: '2026-01-01', mbw: 1 },
    { date: '2026-01-02', mbw: 4 },
    { date: '2026-01-03', mbw: 0 },
    { date: '2026-01-04', mbw: 7 },
    { date: '2026-01-05', source: 'midcycle_onboarding', mbw: 2 },
  ]) });
  assert.equal(lookup('2026-01-05'), 7);
  assert.equal(lookup('2026-01-03'), 3);
  assert.equal(lookup('2026-01-01'), 1);
  assert.equal(lookup('2025-12-31'), 2);
  assert.equal(lookup('2026-01-02'), 3);
});

test('only the first baseline can override the starting weight', () => {
  assert.equal(render({ initialWeight: 1, samplings: [
    { isBaselineEstimate: true, mbw: 0 },
    { isBaselineEstimate: true, mbw: 3 },
  ] })('2026-01-01'), 1);
  assert.equal(render({})('2026-01-01'), 0.5);
  assert.equal(render(null)('2026-01-01'), 0);
});

test('mixed dates compare as strings for eligibility and timestamps for ordering', () => {
  const lookup = render({ samplings: [
    { date: '2026-01-02T01:00:00+08:00', mbw: 3 },
    { date: '2026-01-01T22:00:00Z', mbw: 2 },
  ] });
  assert.equal(lookup('2026-01-03'), 2);
  assert.equal(lookup('2026-01-01'), 0.5);
});

test('missing dates preserve filter-before-sort order', () => {
  const lookup = render({ samplings: [
    { date: '2026-01-01', mbw: 1 },
    { date: '2026-01-03', mbw: 3 },
    { mbw: 4 },
    { date: '2026-01-02', mbw: 2 },
  ] });
  assert.equal(lookup('2026-01-02'), 1);
  assert.equal(lookup('2026-01-03'), 3);
});

test('sampling work is lazy and reused and a new render sees updated samples', () => {
  let reads = 0;
  const pond = { get samplings() { reads++; return [{ date: '2026-01-01', mbw: reads }]; } };
  const lookup = render(pond);
  assert.equal(lookup(), 0);
  assert.equal(reads, 0);
  assert.equal(lookup('2026-01-01'), 1);
  assert.equal(lookup('2026-01-02'), 1);
  assert.equal(reads, 1);
  assert.equal(render(pond)('2026-01-01'), 2);
});
