const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shrimply-workflow-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: os.devNull } }).trim();
  const put = (name, text) => { const p = path.join(root, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  git('init', '-b', 'workflow-test'); git('config', 'user.name', 'Workflow Test'); git('config', 'user.email', 'workflow@example.invalid'); git('config', 'commit.gpgsign', 'false'); git('config', 'core.hooksPath', path.join(root, '.no-hooks'));
  put('.gitignore', '.workflow-state/\noutput/\ntmp/\n');
  put('firebase.json', JSON.stringify({ functions: { source: 'functions' }, firestore: { rules: 'firestore.rules', indexes: 'firestore.indexes.json' }, storage: { rules: 'storage.rules' }, hosting: { public: 'web/out' } }));
  put('scripts/workflow/example.test.cjs', '// standard-library-only local test\n');
  put('scripts/run-tests.cjs', '// runner\n'); put('package.json', '{}\n'); put('package-lock.json', '{}\n');
  put('web/page.js', 'before\n'); put('functions/index.js', '// functions\n');
  git('add', '.'); git('commit', '-m', 'fixture');
  return { root, git, put };
}
const gate = { passed: true, checks: { git: true, secrets: true, androidIdentity: true, androidIntegrity: true, changedCode: true } };
module.exports = { fixture, gate };
