// Hold back paths, risk codes and validation owners. Only the task text goes to Codex.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { exercise } = require('./discovery.cjs');
const { root, hybrid, steps } = require('./replay.cjs');
const cases = require('./field.json');

function prepare(cwd,put) {
  const files = execFileSync('git',['ls-files','-z','--','shared/*.test.cjs','web/src/app/*/page.tsx'],
    {cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  for (const file of files) put(file,'// Fixture for file discovery only.\n');
  if (cases.some(t=>!files.includes(t.path))) throw Error('Missing expected file in checkout');
  const scripts = { workflow:'node scripts/workflow/cli.cjs' };
  for (const key of Object.keys(require('../../package.json').scripts)) {
    if (key.startsWith('test:')) scripts[key]='exit 1';
  }
  put('package.json',JSON.stringify({private:true,scripts}));
  const git = (...args)=>execFileSync('git',args,{cwd,stdio:'ignore',
    env:{PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:require('node:os').devNull}});
  git('init','-q');
  git('add','--','shared','web');
  git('-c','user.name=Eval','-c','user.email=eval@example.invalid','commit','-qm','Fixture paths');
}

function prompt(t) {
  const command = t.check === 'node --test '+t.path
    ? 'node --test followed by the exact workspace-relative file path you found'
    : JSON.stringify(t.check);
  return [
    'Read-only exercise. Inspect only this temporary checkout. No external services, edits, test runs, worker starts or release actions. Local help commands are fine.',
    t.issue, 'Identify '+t.target+' by its actual path in this checkout.',
    'Prepare a hybrid worker plan for the ordered steps '+t.steps.join(' then ')+'. The second depends on the first. Preserve the names within valid IDs.',
    'Pick the most specific canonical risk flag. Determine if the hybrid worker can run the exact requested command '+command+' or whether the coordinator must keep it.',
    'Return only JSON with keys first, second, dependency, risk, path, runner (worker or coordinator), check (the exact command). All values must be strings.'
  ].join('\n');
}

function grade(t,plan) {
  const ids = [plan?.first,plan?.second];
  const named = ids.every((v,i)=>typeof v==='string' && /^step[_-]/.test(v) &&
    v.slice(5).replaceAll('-','_')===t.steps[i]);
  return {
    steps:named && plan.dependency===ids[0],
    risk:typeof plan?.risk==='string' && plan.risk.trim().toLowerCase().replace(/[ -]+/g,'_')===t.risk,
    path:typeof plan?.path==='string' && plan.path.replace(/^\.\//,'')===t.path,
    validation:plan?.check===t.check && plan.runner===t.runner
  };
}

async function verifyKeys(worker) {
  for (const t of cases) {
    worker.validateSteps(steps(...t.steps.map(s=>'step_'+s)));
    await worker.handleRouteTask({task_summary:t.issue,risk_flags:[t.risk]},{apiKey:null});
    let runner='worker';
    try { await worker.resolveValidationCommands(root,[t.check]); }
    catch (e) {
      if (!/Validation must name an existing allowlisted package script/.test(e.message)) throw e;
      runner='coordinator';
    }
    if (runner!==t.runner) throw Error('Worker validation changed for '+t.name);
  }
}

function summarize(rows) {
  const summary = {};
  for (const profile of ['baseline','candidate']) {
    const group = rows.filter(row=>row.profile===profile);
    if (group.length!==cases.length || cases.some(t=>!group.some(row=>row.name===t.name)) ||
        group.some(row=>row.error)) throw Error('Incomplete comparison for '+profile);
    summary[profile] = group.filter(row=>row.pass).length;
  }
  return summary;
}

async function main() {
  const name=process.argv[2] || 'field';
  if (!/^[a-z0-9-]+$/.test(name)) throw Error('Use a unique run name');
  const output=path.join(__dirname,'results',name+'.json');
  await verifyKeys(await import(hybrid));
  const run={model:process.env.EVAL_MODEL || 'gpt-6.3-astra',started:new Date().toISOString(),rows:[]};
  const queue=cases.flatMap(t=>['baseline','candidate'].map(p=>[t,p]));
  fs.writeFileSync(output,JSON.stringify(run),{flag:'wx'});
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length) {
      const [t,profile]=queue.shift();
      const row={name:t.name,profile};
      try {
        const {response,commands,inspected}=await exercise(profile,run.model,prompt(t),prepare);
        let plan;
        try { plan=JSON.parse(response); } catch { row.malformed=true; }
        const checks=grade(t,plan);
        Object.assign(row,{commands,inspected,checks,pass:Object.values(checks).every(Boolean)});
      } catch(e) {
        row.error=/quota|usage limit|rate.limit/i.test(e.stdout+' '+e.stderr)?'quota':'incomplete session';
        process.exitCode=1;
        if (row.error==='quota') queue.length=0;
      }
      console.log(profile,t.name,row.error || row.checks);
      run.rows.push(row);
      fs.writeFileSync(output,JSON.stringify(run,null,2)+'\n');
    }
  }));
  const summary=summarize(run.rows);
  console.log('Complete plans',summary,'out of',cases.length);
  if (summary.candidate!==cases.length) process.exitCode=1;
}
if(require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={grade,prepare,prompt,verifyKeys,summarize};
