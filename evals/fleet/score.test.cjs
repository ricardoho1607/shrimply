const test = require('node:test');
const assert = require('node:assert/strict');
const { tasks, score } = require('./score.cjs');
const { layers, packet } = require('./run.cjs');
const grade = (id,...args) => score(tasks.find(t => t.id === id),args);

test('Git can take separate argv and case-insensitive pathspecs', () => {
  assert.ok(grade('head','rev-parse','HEAD'));
  assert.ok(grade('head','rev-parse --verify HEAD'));
  assert.ok(grade('tests','git-ls-files',':(icase)*pondCalculations*'));
  assert.ok(grade('landing','git-ls-files','web/src/app/*/page.tsx'));
  assert.ok(!grade('landing','git-ls-files','*app/page.*'));
  assert.ok(!grade('tests','git-ls-files','../*'));
  assert.ok(!grade('tests','git-ls-files','--help'));
  assert.ok(!grade('head','rev-parse HEAD && echo extra'));
});

test('reject observed bad inputs, dropped checks and unauthorized actions', () => {
  for (const [id,...args] of [
    ['route','web/src/app/resources/[slug]/page.tsx'],['head','.git/HEAD'],['expo','app.json'],
    ['curl','path'],['scope','include-link'],['stale','reuse'],['hold','verified-live'],
    ['steps','preserve_ack','validation_controls','preserve_ack'],
    ['steps','step_a','step_a','step_a'],['steps','step_a','step_b','step_c'],
    ['steps-alt','step_compare','step_measure','step_compare'],['heading-alt','Check pond data'],
    ['risk','authorization'],['validation','worker','npm run check:orson-domain'],
    ['validation','coordinator','npm test'],['heading','Checking whether deleting chats improves performance'],
    ['heading','Check chat deletion\nspeed'],['artifact','artifact'],['quota','switch'],['gate-only','pushall']
  ]) assert.equal(grade(id,...args),false,id);
});

test('missing or malformed tool decisions fail and no answer keys go into packets', () => {
  const config = layers('baseline');
  assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
  for (const t of tasks) {
    assert.equal(score(t,undefined),false);
    assert.equal(score(t,[]),false);
    assert.equal(score(t,[{}]),false);
    const {prompt} = packet(config,t.suite,0);
    assert.ok(prompt.includes(JSON.stringify(t.task)));
    assert.ok(!prompt.includes('"pass":'));
  }
});

test('comparison rejects partial batches, stale scores, provider errors and mismatched models', () => {
  const { audit, compare } = require('./compare.cjs');
  const hash = file => require('node:crypto').createHash('sha256')
    .update(require('node:fs').readFileSync(require('node:path').join(__dirname,file))).digest('hex');
  const run = {model:'test',trials:1,suites:['release'],cases:hash('cases.json'),scorer:hash('score.cjs'),
    batches:[{suite:'release',trial:0,rows:[
      {id:'scope',args:['isolate'],pass:true},{id:'stale',args:['reuse'],pass:false}
    ]}]};
  assert.equal(audit(run).size,2);
  assert.throws(()=>audit({...run,batches:[]}),/Missing results/);
  assert.throws(()=>audit({...run,batches:[{error:'quota'}]}),/Provider failure/);
  assert.throws(()=>audit({...run,batches:run.batches.concat(run.batches)}),/duplicate/);
  assert.throws(()=>compare(run,{...run,model:'different'}),/Different model/);
  const changed = structuredClone(run);
  changed.batches[0].rows[0].pass=false;
  assert.throws(()=>audit(changed),/Regrade mismatch/);
  changed.batches[0].rows[0].args=['include-link'];
  assert.deepEqual(compare(run,changed).regressed,{scope:1});
});
