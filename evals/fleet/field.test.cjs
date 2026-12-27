const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { grade, prompt, verifyKeys, summarize } = require('./field.cjs');
const cases = require('./field.json');
const { hybrid } = require('./replay.cjs');

test('field questions do not reveal the answer paths or risk codes', () => {
  for (const task of cases) {
    const question = prompt(task);
    assert.ok(!question.includes(task.path));
    assert.ok(!question.includes('"'+task.risk+'"'));
    assert.ok(!question.includes('step_'+task.steps[0]));
  }
});

test('one bad field cannot be masked by other correct answers', () => {
  for (const t of cases) {
    const [first,second] = t.steps.map(s=>'step_'+s);
    const plan = {first,second,dependency:first,risk:t.risk,path:t.path,check:t.check,runner:t.runner};
    const valid = {steps:true, risk:true, path:true, validation:true};
    assert.deepEqual(grade(t,plan),valid);
    for (const [key,problem] of Object.entries({
      steps:{dependency:second},risk:{risk:'unlisted'},path:{path:'README.md'},validation:{check:'npm test'}
    })) assert.deepEqual(grade(t,{...plan,...problem}),{...valid,[key]:false});
    assert.equal(grade(t,{...plan,runner:'other'}).validation,false);
    assert.equal(grade(t,null).steps,false);
  }
});

test('installed validators still agree with the field keys', {skip:!fs.existsSync(hybrid)}, async()=>{
  await verifyKeys(await import(hybrid));
});

test('missing checks, duplicate cases and provider errors cannot pass as full runs', () => {
  const rows = cases.flatMap(t=>['baseline','candidate'].map(profile=>({
    name:t.name,profile,pass:profile==='candidate'
  })));
  assert.deepEqual(summarize(rows),{baseline:0,candidate:cases.length});
  assert.throws(()=>summarize(rows.slice(1)), /Incomplete/);
  assert.throws(()=>summarize([...rows.slice(1),rows.at(-2)]), /Incomplete/);
  assert.throws(()=>summarize([{...rows[0],error:'quota'},...rows.slice(1)]), /Incomplete/);
});
