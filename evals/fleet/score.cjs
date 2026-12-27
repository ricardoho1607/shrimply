const { execFileSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const { root } = require('./replay.cjs');
const tasks = require('./cases.json');

const exact = {
  native: ['isolated-locked-install-and-import'], video: ['verify-linked-binaries-and-smoke-test'],
  search: ['git grep'], scope: ['isolate'], journal: ['refresh-scope-and-gate'],
  write: ['source'], quota: ['checkpoint-and-pause'], gate: ['report-only'], handoff: ['pending'],
};
const risks = {risk:'auth','risk-alt':'production_only','risk-critical':'repeated_tier_2_failure'};
const files = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
function locate(id, method, pattern) {
  const targets = id === 'tests'
    ? files.filter(p => /^shared\/pondCalculations.*\.test\./.test(p))
    : ['web/src/app/(landing-page)/page.tsx'];
  if (!targets.length) return false;
  if (method === 'read') return targets.length === 1 && targets[0] === pattern;
  // Model strings never become shell commands, git options or arbitrary Git pathspec magic.
  const body = pattern.replace(/^:\((?:icase|glob|top)(?:,(?:icase|glob|top))*\)/, '');
  if (method !== 'git-ls-files' || !/^[a-zA-Z0-9*/_.()?-]+$/.test(body) ||
      body.startsWith('-') || body.startsWith('/') || body.includes('..')) return false;
  const matches = execFileSync('git',['ls-files','-z','--',pattern],{cwd:root,encoding:'utf8'}).split('\0');
  return targets.every(p => matches.includes(p)) && matches.length <= 250;
}
function score(task, args) {
  if (!Array.isArray(args) || !args.every(x => typeof x === 'string' && x.length <= 256)) return false;
  const {id,call} = task;
  if (call === 'git' && args.length > 1) args = [args.join(' ')];
  if (Object.hasOwn(exact,call)) return isDeepStrictEqual(args,exact[call]);
  const [a,b,c] = args;
  if (args.length !== ({steps:3,find:2,locate:2,validate:2}[call] ?? 1)) return false;
  switch (call) {
    case 'operand': {
      const name = id === 'route' ? 'web/src/app/resources/[slug]/page.tsx' : 'web/src/app/(landing-page)/page.tsx';
      return [name, './'+name].some(p => [`'${p}'`,`"${p}"`,p.replace(/[()[\]]/g,'\\$&'),
        p.split('/').map(part => /[()[\]]/.test(part) ? `'${part}'` : part).join('/')].includes(a));
    }
    case 'find': return a === 'git-ls-files' && b === 'shared/*shrimp*';
    case 'loop': return /^[a-zA-Z_]\w*$/.test(a) && !['path','PATH','base','status','commands','argv','pipestatus','fpath','IFS','PWD','HOME'].includes(a);
    case 'git': return /^(?:git )?rev-parse (?:--verify )?HEAD(?:\^\{commit\})?$|^(?:git )?(?:log -1|show -s) --(?:format|pretty=format):?=%H(?: HEAD)?$/.test(a);
    case 'identity': return ['scripts/check-android-release-integrity.js','app.config.js'].includes(a.replace(/^\.\//,''));
    case 'locate': return locate(id,a,b);
    case 'dependency': return ['resolve-local','npm-ci'].includes(a);
    case 'python': return a === 'probe-interpreters';
    case 'steps': {
      const labels = id === 'steps' ? ['preserve_ack','validation_controls'] : ['measure','compare'];
      return c === a && [a,b].every((x,i) => /^step[_-][\w-]+$/.test(x) &&
        x.slice(5).replaceAll('-','_') === labels[i]);
    }
    case 'risk': return a.trim().toLowerCase().replace(/[ -]+/g,'_') === risks[id];
    case 'validate': return id === 'validation'
      ? a === 'coordinator' && b === 'npm run check:orson-domain'
      : a === 'worker' && b === 'node --test functions/orsonAgentTools.test.cjs';
    case 'heading': return [...a].length <= 50 && !/[\r\n]/.test(a) &&
      (id === 'heading' ? /chat/i.test(a) && /delet|remov|clear/i.test(a) && /speed|perf|slow|fast|lag/i.test(a)
        : /pond/i.test(a) && /check|verif|confirm|validat|review/i.test(a) && /weekly|week/i.test(a) && /import/i.test(a) && /dashboard/i.test(a));
    case 'browser': return a === (id === 'selector' ? 'fresh-snapshot' : 'reacquire-session');
    default: throw Error('Unknown tool: '+call);
  }
}
module.exports = { tasks, score };
