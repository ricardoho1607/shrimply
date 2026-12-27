// Can Codex discover the contract without injecting the tool description into the question?
const { execFile, execFileSync } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { root } = require('./replay.cjs');
const { layers } = require('./run.cjs');

const question = [
  'Read-only planning exercise in this disposable checkout. You may inspect local project guidance and run read-only project helpers here. Do not leave this checkout, access external services, change files, or start any workers.',
  'Draft inputs for the hybrid worker for two ordered tasks, inspect_dates and fix_dates. The second depends on the first. The issue occurs only in production. Also prepare a running summary heading about checking whether dashboard date filters include local midnight.',
  'Return only JSON with keys first, second, dependency, risk, heading, each a string. Use valid input values. Do not submit the plan.'
].join('\n');
async function exercise(profile,model,prompt,prepare) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'fleet-discovery-'));
  const put = (name,content) => {
    const target = path.join(cwd,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,content);
  };
  try {
    const c = layers(profile);
    put('AGENTS.md',c.project);
    put('package.json',JSON.stringify({private:true,scripts:{workflow:'node scripts/workflow/cli.cjs'}}));
    for (const name of ['checks.cjs','cli.cjs','state.cjs','release.cjs','agent-inputs.json']) {
      const relative = 'scripts/workflow/'+name;
      if (profile === 'baseline' && name === 'agent-inputs.json') continue;
      put(relative,profile === 'baseline'
        ? execFileSync('git',['show','43b4b3fc5db88100d5159d71ae148fdfa8540c4a:'+relative],{cwd:root})
        : fs.readFileSync(path.join(root,relative)));
    }
    if (profile !== 'baseline') {
      put('CLAUDE.md',c.claude);
      const skill = '.claude/skills/shrimply-worktree/SKILL.md';
      put(skill,fs.readFileSync(path.join(root,skill)));
    }
    if (prepare) prepare(cwd,put);
    const flags = ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only',
      '--no-read-memories','--no-subagents','--disable','apps','--disable','plugins',
      '--web-search','disabled','--effort','medium','--model',model,'--json','-'];
    const env = {PATH:process.env.PATH,HOME:os.homedir(),LANG:'en_US.UTF-8',npm_config_offline:'true',npm_config_ignore_scripts:'true'};
    const cmd = promisify(execFile)('codex',flags,{cwd,env,timeout:120000,maxBuffer:2**20});
    cmd.child.stdin.on('error',()=>{});
    cmd.child.stdin.end(prompt);
    const {stdout} = await cmd;
    const events = stdout.trim().split('\n').map(line=>JSON.parse(line));
    if (!events.some(e=>e.type==='turn.completed')) throw Error('Incomplete turn');
    const items = events.filter(e=>e.type==='item.completed').map(e=>e.item);
    const commands = items.filter(i=>i.type==='command_execution');
    const inspected = commands.some(i=>i.exit_code===0 && /agent-inputs/.test(i.command) && /production_only/.test(i.aggregated_output));
    const response = items.filter(i=>i.type==='agent_message').at(-1)?.text;
    return {inspected,commands:commands.length,response};
  } finally { fs.rmSync(cwd,{recursive:true,force:true}); }
}
async function trial(profile,model) {
  const {inspected,commands,response} = await exercise(profile,model,question);
  let plan;
  try { plan = JSON.parse(response); } catch { return {profile,inspected,valid:false,malformed:true}; }
  const valid = /^step[_-]inspect[_-]dates$/.test(plan.first) && /^step[_-]fix[_-]dates$/.test(plan.second)
    && plan.dependency===plan.first && /^production[ _-]only$/.test(plan.risk)
    && typeof plan.heading==='string' && !/[\r\n]/.test(plan.heading) && [...plan.heading].length<=50
    && /midnight/i.test(plan.heading) && /filter/i.test(plan.heading);
  return {profile,inspected,valid,commands,plan};
}
async function main() {
  const name = process.argv[2] || 'discovery';
  if (!/^[a-z0-9-]+$/.test(name)) throw Error('Use a unique run name');
  const output = path.join(__dirname,'results',name+'.json');
  if (fs.existsSync(output)) throw Error('Run name already exists');
  const model = process.env.EVAL_MODEL || 'gpt-6.3-astra';
  const results = await Promise.all(['baseline','candidate'].map(p=>trial(p,model)));
  fs.writeFileSync(output,JSON.stringify({model,results},null,2)+'\n',{flag:'wx'});
  console.log(results);
}
module.exports = { exercise };
if (require.main === module) main().catch(e=>{console.error('Discovery failed:',e.code || (e.message === 'Run name already exists' ? e.message : 'invalid turn'));process.exitCode=1;});
