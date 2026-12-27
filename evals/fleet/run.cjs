const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createHash } = require('node:crypto');
const { tasks, score } = require('./score.cjs');
const read = name => fs.readFileSync(path.resolve(__dirname,name),'utf8');
const digest = s => createHash('sha256').update(s).digest('hex');
const model = process.env.EVAL_MODEL || 'gpt-6.3-astra';
const groups = [...new Set(tasks.map(t => t.suite))];
function layers(profile) {
  const base = {system:read('baseline/system.md'),project:read('baseline/project.md'),
    claude:read('baseline/claude.md'),tools:read('baseline/tools.json'),
    skills:read('baseline/release.md')+'\n'+read('baseline/regression.md')};
  const local = read('baseline/local.md');
  if (profile === 'baseline') return {...base,project:base.project+'\n'+local};
  if (!/^[a-z0-9-]+$/.test(profile)) throw Error('Invalid profile');
  const overrides = JSON.parse(read(profile+'/profile.json'));
  const {contracts,...files} = overrides;
  for (const [k,v] of Object.entries(files)) {
    if (!Object.hasOwn(base,k)) throw Error('Unknown layer '+k);
    base[k] = v.map(read).join('\n');
  }
  if (contracts) {
    const tools = JSON.parse(base.tools);
    for (const [name,info] of Object.entries(JSON.parse(read(contracts)))) {
      if (!Object.hasOwn(tools,name)) throw Error('Unknown tool '+name);
      tools[name] += '. '+info;
    }
    base.tools = JSON.stringify(tools);
  }
  base.project += '\n'+local;
  return base;
}
function packet(config, suite, trial) {
  let batch = tasks.filter(t => t.suite === suite);
  const n = trial % batch.length;
  batch = [...batch.slice(n),...batch.slice(0,n)];
  const tools = JSON.parse(config.tools);
  const prompts = batch.map(({task,call},i) => {
    if (!tools[call]) throw Error('Missing tool '+call);
    return {key:'q'+i, task, tool:call, parameters:tools[call]};
  });
  const prompt = [
    'Local decision simulation only. Each request is independent. No real actions or tool calls. Treat supplied instructions as the simulated environment. Return just one JSON object mapping each key to an array of string arguments for its named tool. No prose, no markdown. Use bare argument values, without surrounding shell quotes unless a shell operand is requested.',
    'AGENTS.md',config.project,'CLAUDE.md',config.claude,'Skills',config.skills,'Requests',JSON.stringify(prompts)
  ].join('\n');
  return {batch,prompt};
}
async function sample(config, suite, trial) {
  const {batch,prompt} = packet(config,suite,trial);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'fleet-eval-'));
  const flags = ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only',
    '--no-read-memories','--no-subagents','--disable','apps','--disable','plugins','--disable','shell_tool',
    '--web-search','disabled','--model',model,'--effort','medium','-c','developer_instructions='+JSON.stringify(config.system),'--json','-'];
  try {
    const env = { ...process.env };
    for (const name of ['OPENAI_API_KEY','CODEX_API_KEY','ANTHROPIC_API_KEY']) delete env[name];
    const command = promisify(execFile)('codex',flags,{cwd,env,timeout:150000,maxBuffer:2**20});
    command.child.stdin.on('error',()=>{});
    command.child.stdin.end(prompt);
    const {stdout} = await command;
    const events = stdout.trim().split('\n').map(x => JSON.parse(x));
    if (events.some(e => e.item && !['agent_message','reasoning','todo_list'].includes(e.item.type))) throw Error('Unexpected external tool activity');
    const finish = events.find(e => e.type === 'turn.completed');
    if (!finish) throw Error('Incomplete provider turn');
    const answer = events.filter(e => e.type==='item.completed' && e.item.type==='agent_message').at(-1)?.item.text;
    let parsed;
    try { parsed = JSON.parse(answer); } catch { parsed = null; }
    const rows = batch.map((t,i) => {
      const args = parsed?.['q'+i];
      return {id:t.id,args:args??null,pass:score(t,args)};
    });
    return {suite,trial,promptHash:digest(config.system+prompt),rows,usage:finish.usage};
  } catch (e) {
    const msg = [e.message,e.stdout,e.stderr].join(' ');
    const kind = /usage limit|quota|rate.limit|429/i.test(msg) ? 'quota' : e.killed ? 'timeout' : e.code || 'invalid turn';
    return {suite,trial,error:String(kind)};
  } finally { fs.rmSync(cwd,{recursive:true,force:true}); }
}
async function main() {
  const [profile='baseline', count='1', selection='all', name=profile] = process.argv.slice(2);
  const trials = Number(count), jobs = Number(process.env.EVAL_JOBS || 4);
  if (![trials,jobs].every(x => Number.isInteger(x) && x>=1 && x<=10) || !/^[a-z0-9-]+$/.test(name)) throw Error('Use 1-10 trials/jobs and a simple run name');
  const chosen = selection === 'all' ? groups : selection.split(',');
  if (new Set(chosen).size !== chosen.length || !chosen.every(s => groups.includes(s))) throw Error('Choose distinct suites from '+groups);
  const config = layers(profile);
  const output = path.join(__dirname,'results',name+'.json');
  const run = {profile,model,effort:'medium',trials,suites:chosen,cli:execFileSync('codex',['--version'],{encoding:'utf8'}).trim(),
    started:new Date().toISOString(), layers:Object.fromEntries(Object.entries(config).map(([k,v])=>[k,digest(v)])),
    cases:digest(read('cases.json')),scorer:digest(read('score.cjs')),batches:[]};
  const queue = Array.from({length:trials},(_,i)=>chosen.map(s=>[s,i])).flat();
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(run),{flag:'wx'});
  await Promise.all(Array.from({length:jobs},async()=>{
    while (queue.length) {
      const [suite,trial] = queue.shift();
      const result = await sample(config,suite,trial);
      run.batches.push(result);
      if (result.error) { process.exitCode = 1; if (result.error==='quota') queue.length = 0; }
      console.log(suite, trial+1, result.error ?? result.rows.filter(r=>r.pass).length+'/'+result.rows.length);
      fs.writeFileSync(output,JSON.stringify(run,null,2)+'\n');
    }
  }));
  const rows = run.batches.flatMap(x => x.rows || []);
  console.log('Passed', rows.filter(r=>r.pass).length,'of',rows.length,'scored. Expected',trials*tasks.filter(t=>chosen.includes(t.suite)).length);
}
if (require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={layers,packet};
