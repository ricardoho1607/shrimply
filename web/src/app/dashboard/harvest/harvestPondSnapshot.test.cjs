const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

test('harvest decodes each pond once per snapshot and ignores stale listeners', () => {
  const source = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
  const effect = source.match(/useEffect\(\(\) => \{\s*setPonds\(\[\]\);[\s\S]*?\}, \[companyId, user\?\.uid\]\);/);
  assert.ok(effect);
  const subscribe = new Function(
    'useEffect', 'companyId', 'user', 'db', 'collection', 'onSnapshot', 'query', 'orderBy',
    'setPonds', 'setPondsResolved', 'setHarvestRecords', 'setHarvestRecordsResolved',
    'return ' + ts.transpile(effect[0], { target: ts.ScriptTarget.ES2022 }),
  );
  let receive, ponds, resolved;
  const noop = () => {};
  const cleanup = subscribe(fn => fn(), 'company', {}, {}, (...args) => args.at(-1),
    (name, callback) => {
      if (name === 'ponds') receive = callback;
      return noop;
    }, noop, noop, value => { ponds = value; }, value => { resolved = value; }, noop, noop);

  let reads = 0;
  const samplings = [{ mbw: 3 }, { mbw: 2 }];
  let data = { pondName: 'First', samplings, initialWeight: 0, postHarvestRemainingPopulation: 0 };
  const doc = { id: 'p1', data: () => { reads++; return data; } };
  receive({ docs: [doc, { id: 'p2', data: () => ({ samplings: null }) }] });
  assert.equal(reads, 1);
  assert.equal(resolved, true);
  assert.deepEqual(ponds.map(pond => pond.id), ['p1', 'p2']);
  assert.equal(ponds[0].samplings, samplings);
  assert.equal(ponds[0].initialWeight, 0.5);
  assert.equal(ponds[0].postHarvestRemainingPopulation, 0);
  assert.equal(ponds[1].postHarvestRemainingPopulation, null);
  assert.deepEqual(ponds[1].samplings, []);
  assert.equal(ponds[0].pondCycleId, 'p1');

  data = { pondName: 'Updated', samplings: 'bad', pondCycleId: 'cycle' };
  receive({ docs: [doc] });
  assert.equal(reads, 2);
  assert.equal(ponds.length, 1);
  assert.equal(ponds[0].pondName, 'Updated');
  assert.equal(ponds[0].pondCycleId, 'cycle');
  assert.deepEqual(ponds[0].samplings, []);
  receive({ docs: [] });
  cleanup();
  receive({ docs: [doc] });
  assert.equal(reads, 2);
  assert.deepEqual(ponds, []);
});
