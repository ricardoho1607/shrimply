// Regrade saved decisions and reject missing trials, incomparable runs, or stale graders.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { score, tasks } = require('./score.cjs');
const sha = file => createHash('sha256').update(fs.readFileSync(path.join(__dirname,file))).digest('hex');

function audit(run) {
  assert.equal(run.cases,sha('cases.json'),'Case set changed. Rerun both profiles.');
  assert.equal(run.scorer,sha('score.cjs'),'Scorer changed. Rerun both profiles.');
  assert.ok(Number.isInteger(run.trials) && run.trials>0 && run.trials<=10);
  assert.ok(run.suites.length && new Set(run.suites).size === run.suites.length);
  assert.ok(run.suites.every(suite=>tasks.some(t=>t.suite===suite)), 'Unknown suite');
  const expected = new Set();
  for (let i=0;i<run.trials;i++) for (const t of tasks) {
    if (run.suites.includes(t.suite)) expected.add(t.id+'/'+i);
  }
  const rows = new Map();
  for (const batch of run.batches) {
    assert.ok(!batch.error,'Provider failure in '+batch.suite);
    for (const row of batch.rows) {
      const key = row.id+'/'+batch.trial;
      assert.ok(expected.delete(key),'Unexpected or duplicate result '+key);
      const task = tasks.find(t=>t.id===row.id);
      assert.equal(batch.suite,task.suite);
      assert.equal(row.pass,score(task,row.args),'Regrade mismatch '+key);
      rows.set(key,row.pass);
    }
  }
  assert.equal(expected.size,0,'Missing results. Wait for a complete run.');
  return rows;
}
function compare(first,second) {
  for (const field of ['model','cli','effort','trials','suites']) assert.deepEqual(first[field],second[field],'Different '+field);
  const before = audit(first), after = audit(second);
  const summary = {total:before.size,before:0,after:0,fixed:{},regressed:{}};
  for (const [key,a] of before) {
    const b = after.get(key);
    summary.before+=Number(a); summary.after+=Number(b);
    if (a===b) continue;
    const changes = b ? summary.fixed : summary.regressed;
    const id = key.split('/')[0];
    changes[id] = (changes[id]||0)+1;
  }
  return summary;
}
if (require.main === module) {
  const [a='baseline-final',b='candidate-final'] = process.argv.slice(2);
  const read = name => {
    assert.match(name,/^[a-z0-9-]+$/);
    return JSON.parse(fs.readFileSync(path.join(__dirname,'results',name+'.json'),'utf8'));
  };
  const result = compare(read(a),read(b));
  console.log(JSON.stringify(result,null,2));
  if (Object.keys(result.regressed).length) process.exitCode=1;
}
module.exports={audit,compare};
