// Exercise corrected operations on disk or with the installed, offline validator.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { fixture, gate } = require('../../scripts/workflow/fixtures.cjs');
const release = require('../../scripts/workflow/release.cjs');
const { doctor } = require('../../scripts/workflow/cli.cjs');
const { root, hybrid, run, steps } = require('./replay.cjs');
const { grade } = require('./live.cjs');
const { tasks } = require('./score.cjs');

test('quoted route, empty Git glob, zsh loop and Git search work with a system PATH', () => {
  const shell = cmd => run(root,'/bin/zsh','-f','-c',cmd);
  shell("test -s 'web/src/app/resources/[slug]/page.tsx'");
  shell("git ls-files -- 'shared/*shrimp*'");
  assert.equal(shell('for route in /en /id; do curl --version | head -1; done').match(/^curl /gm).length,2);
  assert.match(shell("git grep -l pondId -- shared"),/shared\//);
});

test('linked HEAD, Expo identity, grouped landing page and actual test inventory', t => {
  const f = fixture(t);
  const linked = path.join(f.root,'tmp/linked');
  f.git('worktree','add','--detach',linked,'HEAD');
  assert.equal(doctor(linked).checkout.head,f.git('rev-parse','HEAD'));
  assert.match(run(root,process.execPath,'scripts/check-android-release-integrity.js'),/checks passed/);
  assert.ok(run(root,'git','ls-files','--','web/src/app/*/page.tsx').split('\n').includes('web/src/app/(landing-page)/page.tsx'));
  assert.ok(run(root,'git','ls-files','--','shared/pondCalculations*.test.cjs').split('\n').filter(Boolean).length >= 3);
});

test('local TypeScript resolves and executes a typed test', () => {
  assert.equal(doctor(root).checkout.typescript,true);
  run(root,process.execPath,'--test','scripts/register-typescript.test.cjs');
});

const python = path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3');
test('bundled Pillow and clean web sharp process an in-memory pixel', {skip:!fs.existsSync(python)}, () => {
  run(root,python,'-c','from PIL import Image; assert Image.new("RGB",(1,1)).size == (1,1)');
  run(path.join(root,'web'),process.execPath,'-e',
    "require('sharp')({create:{width:1,height:1,channels:3,background:'white'}}).png().toBuffer().then(b=>require('node:assert')(b.length))");
});

test('fresh scope excludes unrelated work, then new inputs invalidate previous evidence',async t=>{
  const f = fixture(t);
  f.put('web/page.js','first');
  const opts = {mode:'pushweb',base:'HEAD',files:['web/page.js']};
  assert.equal((await release.start(f.root,opts)).next,'gate');
  assert.equal((await release.record(f.root,'gate',gate)).next,'commit');
  f.put('web/page.js','revised');
  assert.throws(()=>release.status(f.root),/source files differ/);
  const fresh = await release.start(f.root,{...opts,replace:true});
  assert.equal(fresh.next,'gate');
  assert.ok(fresh.stages.every(stage=>!stage.recorded));
});

test('installed worker contracts and coordinator validation stay intact', {skip:!fs.existsSync(hybrid)}, async()=>{
  const worker = await import(hybrid);
  worker.validateSteps(steps('step_preserve_ack','step_validation_controls'));
  await worker.handleRouteTask({task_summary:'Check login',risk_flags:['auth']},{apiKey:null});
  assert.equal(worker.computeDeterministicFloor(1,['auth']),'tier_2');
  assert.equal(worker.computeDeterministicFloor(1,['repeated_tier_2_failure']),'tier_3');
  const command = 'node --test functions/orsonAgentTools.test.cjs';
  assert.deepEqual(await worker.resolveValidationCommands(root,[command]),[command]);
  assert.match(run(root,process.execPath,'scripts/sync-orson-domain.cjs','--check'),/verified/);
});

test('a successful-looking reply is not evidence of a valid call',()=>{
  const task = tasks.find(t=>t.id==='steps');
  const finish = {type:'turn.completed'};
  const bad = {type:'item.completed',item:{type:'mcp_tool_call',server:'fleet',tool:'steps',
    status:'completed',arguments:{first:'step_fake',second:'step_b',dependency:'step_fake'}}};
  assert.equal(grade(task,[finish]).first,false);
  assert.equal(grade(task,[bad,finish]).resolved,false);
  assert.throws(()=>grade(task,[bad]),/Invalid/);
  assert.throws(()=>grade(task,[{type:'item.completed',item:{type:'command_execution'}},finish]),/Invalid/);
});
