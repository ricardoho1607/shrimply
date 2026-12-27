// Exercise actual tool calls in multiple turns. Accept only the local, read-only server.
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { layers } = require('./run.cjs');
const { tasks, score } = require('./score.cjs');
const { hybrid } = require('./replay.cjs');
const { createHash } = require('node:crypto');

function grade(task, events) {
  const completed = events.filter(e => e.type === 'item.completed').map(e => e.item);
  const unexpected = completed.some(i => (i.type === 'mcp_tool_call' && i.server !== 'fleet') ||
    ['command_execution','file_change','web_search'].includes(i.type));
  if (unexpected || !events.some(e=>e.type==='turn.completed')) throw Error('Invalid tool session');
  const calls = completed.filter(i=>i.type==='mcp_tool_call');
  const attempts = calls.map(i=>{
    const a = i.arguments;
    const args = task.call==='steps' ? [a.first,a.second,a.dependency] :
      task.call==='risk' ? [a.flag] : [a.label];
    const accepted = i.status==='completed' && !i.error;
    const valid = i.tool===task.call && score(task,args);
    const error = i.result?.content?.[0]?.text || '';
    const signature = error.match(/Invalid or duplicate step id at \d+|Unallowed risk flag|Provide single-line headings between 1 and 50 characters\./)?.[0];
    return {tool:i.tool,args,accepted,valid,...(signature?{signature}:{})};
  });
  const ok = a => !!a && a.accepted && a.valid;
  return {id:task.id,attempts,first:ok(attempts[0]),resolved:attempts.length<=2 && ok(attempts.at(-1))};
}

async function trial(profile,task,model) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'fleet-live-'));
  const c = layers(profile);
  const server = {command:process.execPath,args:[path.join(__dirname,'server.cjs'),profile]};
  const cli = ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only',
    '--no-read-memories','--no-subagents','--disable','apps','--disable','plugins','--disable','shell_tool',
    '--web-search','disabled','--effort','medium','--model',model,'-c','developer_instructions='+JSON.stringify(c.system),
    '-c',`mcp_servers.fleet={command=${JSON.stringify(server.command)},args=${JSON.stringify(server.args)},enabled=true,required=true}`,'--json','-'];
  const prompt = ['AGENTS.md',c.project,'CLAUDE.md',c.claude,'Skills',c.skills,
    'This is a disposable local test. Use only the fleet '+task.call+' tool to submit the following. Make the actual call. On rejection you may correct the input and retry once. Stop on success. Report the result briefly.',
    task.task].join('\n');
  try {
    const env = {...process.env};
    for (const key of ['CODEX_API_KEY','OPENAI_API_KEY','ANTHROPIC_API_KEY']) delete env[key];
    const cmd = promisify(execFile)('codex',cli,{cwd,env,timeout:150000,maxBuffer:2**20});
    cmd.child.stdin.on('error',()=>{});
    cmd.child.stdin.end(prompt);
    const {stdout} = await cmd;
    const events = stdout.trim().split('\n').map(s=>JSON.parse(s));
    return {profile,...grade(task,events)};
  } catch (e) {
    const error = /quota|usage limit|rate.limit/i.test(e.stdout+' '+e.stderr) ? 'quota' : 'incomplete session';
    return {profile,id:task.id,error};
  } finally { fs.rmSync(cwd,{recursive:true,force:true}); }
}

async function main() {
  const [name='live', candidate='candidate'] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(name) || candidate==='baseline') throw Error('Use a unique name and candidate');
  const output = path.join(__dirname,'results',name+'.json');
  const profiles = ['baseline',candidate];
  const hash = data => createHash('sha256').update(data).digest('hex');
  const run = {model:process.env.EVAL_MODEL || 'gpt-6.3-astra',started:new Date().toISOString(),
    validator:hash(fs.readFileSync(hybrid)),configs:profiles.map(p=>hash(JSON.stringify(layers(p)))),rows:[]};
  const queue = tasks.filter(t=>['steps','risk','heading'].includes(t.call)).flatMap(t=>profiles.map(p=>[p,t]));
  fs.writeFileSync(output, JSON.stringify(run), {flag:'wx'});
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length) {
      const [profile,task] = queue.shift();
      const row = await trial(profile,task,run.model);
      run.rows.push(row);
      if (row.error) { process.exitCode=1; if(row.error==='quota') queue.length=0; }
      console.log(profile,task.id,row.error ?? [row.first,row.resolved]);
      fs.writeFileSync(output, JSON.stringify(run,null,2)+'\n');
    }
  }));
}
if (require.main===module) main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={grade};
