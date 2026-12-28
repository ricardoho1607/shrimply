const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

// Exercise the page's access filter, memo dependencies and displayed DOC lookup together.
const source = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
const section = (start, end) => source.slice(source.indexOf('const ' + start + ' ='), source.indexOf('const ' + end + ' ='));
const display = source.match(/DOC \{(getHarvestDoc[^}]+)/)[1];
const render = new Function('useMemo', 'ponds', 'accessiblePonds', 'harvestRecords', 'getHarvestDoc', 'company',
  ts.transpileModule(`
    ${section('accessiblePondIds', 'formPonds')}
    ${section('accessibleHarvestRecords', 'requiresFullPondAccess')}
    return accessibleHarvestRecords.map(record => record.ponds.map(p => ${display}));
  `, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText);

function makeView() {
  const cache = [];
  return (ponds, accessible, records) => {
    let slot = 0;
    function useMemo(build, deps) {
      const i = slot++;
      if (!cache[i] || deps.some((dep, j) => dep !== cache[i].deps[j])) {
        cache[i] = { deps, value: build() };
      }
      return cache[i].value;
    }
    // Compare source identity, including when two ponds would give the same age.
    return render(useMemo, ponds, accessible, records, pond => pond);
  };
}

test('age uses the first matching snapshot pond in entry order across both cycle checks', () => {
  const ponds = [
    { id: 'a', cycleId: 'old', pondCycleId: 'x' },
    { id: 'b' },
    { id: 'a', cycleId: 'new', pondCycleId: 'y' },
    { id: 'a', cycleId: 'new', pondCycleId: 'x' },
    { id: 'a', cycleId: 'new', pondCycleId: 'x' },
  ];
  const records = [
    { cycleId: 'new', ponds: [
      { pondId: 'a', pondCycleId: 'x' }, { pondId: 'missing' },
      { pondId: 'a', cycleId: 'old' }, { pondId: 'a' },
      { pondId: 'a', pondCycleId: 'unknown' }, { pondId: 'a', cycleId: 'unknown' },
    ] },
    { ponds: [{ pondId: 'b' }, { pondId: 'a' }, { pondId: 'a', pondCycleId: 'y' }] },
  ];
  const result = makeView()(ponds, ponds, records);
  assert.deepEqual(result, [[ponds[3], ponds[0], ponds[2], '-', '-'], [ponds[1], ponds[0], ponds[2]]]);
  assert.equal(result[0][0], ponds[3]);
});

test('age follows refreshed snapshots and access changes without retaining hidden entries', () => {
  const view = makeView();
  const a = { id: 'a', docStart: '2026-01-01' };
  const b = { id: 'b' };
  const records = [{ ponds: [{ pondId: 'a' }, { pondId: 'b' }] }, { ponds: [{ pondId: 'a' }] }];
  const ponds = [a, b];
  assert.deepEqual(view(ponds, ponds, records), [[a, b], [a]]);
  assert.deepEqual(view(ponds, [b], records), [[b]]);
  assert.deepEqual(view(ponds, [], records), []);
  const refreshed = { ...a, docStart: '2026-02-01' };
  assert.deepEqual(view([refreshed], [refreshed], records), [[refreshed], [refreshed]]);
  assert.deepEqual(view([], [], records), []);
});

test('displaying more entries does not rescan the pond snapshot', () => {
  let reads = 0;
  const ponds = Array.from({ length: 100 }, (_, index) => ({
    get id() { reads++; return String(index); },
  }));
  const records = ponds.map((_, index) => ({ ponds: [{ pondId: String(index) }] }));
  const view = makeView();
  assert.equal(view(ponds, ponds, records).length, records.length);
  assert.ok(reads < 10 * ponds.length);
  reads = 0;
  assert.equal(view(ponds, ponds, [...records]).length, records.length);
  assert.equal(reads, 0);
});
