// Only fixed, reviewed commands run here. No transcript text or model output is executable.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { fixture } = require('../../scripts/workflow/fixtures.cjs');
const release = require('../../scripts/workflow/release.cjs');
const root = path.resolve(__dirname, '../..');
const hybrid = path.join(os.homedir(), '.codex/tools/hybrid-antigravity-mcp/server.mjs');

function run(cwd, exe, ...args) {
  const p = spawnSync(exe, args, {cwd, encoding:'utf8', timeout:15000,
    env:{PATH:'/usr/bin:/bin', HOME:os.tmpdir(), GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:os.devNull}});
  if (p.error) throw p.error;
  if (p.status !== 0) throw Error(p.stderr || p.stdout || 'Child failed without output');
  return p.stdout.trim();
}
function steps(first, second) {
  return [first, second].map((id, i) => ({ id, status:'PENDING', description:i ? 'Validate' : 'Implement',
    allowed_paths:['web/page.js'], dependencies:i ? [first] : [] }));
}

async function replay() {
  const results = [];
  async function check(id, signature, operation, kind='native') {
    try {
      await operation();
      results.push({id, kind, reproduced:false, reason:'operation succeeded'});
    } catch (error) {
      const match = error.message.match(signature);
      results.push({id, kind, reproduced:!!match, signature:match?.[0] ?? 'different failure'});
    }
  }
  const cleanup = [];
  try {
    const f = fixture({after: fn => cleanup.push(fn)});
    const linked = path.join(f.root, 'tmp/linked');
    f.git('worktree','add','--detach',linked,'HEAD');
    const zsh = command => run(root, '/bin/zsh', '-f', '-c', command);
    await check('route', /no matches found: web\/src\/app\/resources\/\[slug\]\/page.tsx/,
      () => zsh('test -f web/src/app/resources/[slug]/page.tsx'));
    await check('glob', /no matches found: shared\/\*shrimp\*/, () => zsh('ls shared/*shrimp*'));
    await check('curl', /command not found: curl/, () => zsh('for path in /en /id; do curl --version; done'));
    await check('search', /command not found: rg/, () => zsh('rg --files shared'));
    await check('head', /ENOTDIR/, () => fs.readFileSync(path.join(linked, '.git/HEAD')));
    await check('expo', /Cannot find module '.\/app.json'/, () => run(root, process.execPath,'-e',"require('./app.json')"));
    for (const [id, name] of [['landing','web/src/app/page.tsx'],['tests','shared/pondCalculations.test.ts']]) {
      await check(id, /ENOENT/, () => fs.readFileSync(path.join(root, name)));
    }
    await check('typescript', /Cannot find module 'typescript'/,
      () => run(linked,process.execPath,'-e',"require('typescript')"));
    await check('pillow', /No module named 'PIL'/, () => run(root, '/usr/bin/python3','-c','import PIL'));
    f.put('web/page.js','after');
    f.put('.gitignore',fs.readFileSync(path.join(f.root,'.gitignore'),'utf8')+'node_modules/\n');
    f.git('add','.gitignore'); f.git('commit','-m','fixture ignores dependency directories');
    fs.symlinkSync('tmp/linked', path.join(f.root, 'node_modules'), 'dir');
    const opts = {mode:'pushweb',base:'HEAD',files:['web/page.js']};
    await check('scope',/Explicit files must exactly match/,() => release.start(f.root,opts));
    fs.unlinkSync(path.join(f.root, 'node_modules'));
    await release.start(f.root,opts);
    f.put('web/page.js','revised');
    await check('stale',/Release inputs or branch changed/,() => release.status(f.root));
    if (fs.existsSync(hybrid)) {
      const worker = await import(hybrid);
      await check('steps', /Invalid or duplicate step id at 0/,
        () => worker.validateSteps(steps('preserve_ack','validation_controls')), 'installed validator');
      await check('risk', /Unallowed risk flag: "authorization"/,
        () => worker.handleRouteTask({task_summary:'Review login',risk_flags:['authorization']},{apiKey:null}), 'installed validator');
      await check('validation', /Validation must name an existing allowlisted package script: npm run check:orson-domain/,
        () => worker.resolveValidationCommands(root,['npm run check:orson-domain']), 'installed validator');
    } else {
      for (const id of ['steps','risk','validation']) results.push({id, kind:'unavailable', reproduced:false});
    }
    return results;
  } finally { for (const fn of cleanup.reverse()) fn(); }
}
if (require.main === module) replay().then(results => {
  console.log(JSON.stringify(results,null,2));
  if (results.some(row => !row.reproduced)) process.exitCode = 1;
});
module.exports = { replay, steps, root, hybrid, run };
