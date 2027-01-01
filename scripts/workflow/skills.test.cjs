const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const skills = '.agents/skills';
const rules = read('AGENTS.md');

test('shared task table resolves every skill in a clean checkout', () => {
  const names = fs.readdirSync(path.join(root, skills), {withFileTypes: true})
    .filter(d => d.isDirectory()).map(d => d.name);
  const table = rules.split('\n').filter(line => line.startsWith('| ')).slice(2)
    .map(line => line.split('|')[2]).join(' ');
  for (const name of names) {
    assert(table.split(/[^a-z0-9-]+/).includes(name), name);
    const text = read(skills+'/'+name+'/SKILL.md');
    assert.equal(text.match(/^name: (.+)$/m)?.[1], name);
    assert.match(text, /^description: .+/m);
  }
  for (const name of table.match(/[a-z]+(?:-[a-z]+)+|fbpost/g)) assert(names.includes(name), name);
  assert(!fs.existsSync(path.join(root, 'CLAUDE.md')));
});

test('instructions link to available local references and assets', () => {
  const files = fs.readdirSync(path.join(root, skills), {recursive:true})
    .filter(file => file.endsWith('.md')).map(file => path.join(skills,file));
  for (const file of ['AGENTS.md', ...files]) {
    for (const [,link] of read(file).matchAll(/\]\(([^)# ]+)/g)) {
      if (/^https?:/.test(link)) continue;
      const target = path.resolve(root, path.dirname(file), link);
      assert(target.startsWith(root+path.sep) && fs.existsSync(target), file+' -> '+link);
    }
  }
});

test('compact checks and shortcuts use the current deployment workflow', () => {
  const gate = read(skills+'/shrimply-compact-release-gate/SKILL.md');
  const release = read(skills+'/shrimply-release-shortcuts/SKILL.md');
  assert(gate.includes('../shrimply-release-shortcuts/SKILL.md'));
  assert(release.includes('../shrimply-compact-release-gate/SKILL.md'));
  assert.match(release, /cloudflare-start/);
  assert.match(release, /handoffReady:true/);
  assert.doesNotMatch(gate+release, /vercel(?:@\S+)?\s+(?:--prod|deploy|link)/i);
  assert(read('.github/workflows/cloudflare.yml').includes('v4.6'));
});

test('thread cleanup shortcut enforces merge and worktree safety rules', () => {
  const cleanup = read(skills+'/shrimply-thread-cleanup/SKILL.md');
  assert(cleanup.includes('../shrimply-worktree/SKILL.md'));
  assert.match(cleanup, /\bCLEAR\b/);
  assert.match(cleanup, /\bCLEARALL\b/);
  assert.match(cleanup, /t3_thread_organize/);
  assert.match(cleanup, /git worktree remove/);
  assert.match(cleanup, /origin\/v4\.6/);
  assert.match(cleanup, /Total data cleared:.*GB/);
  assert.doesNotMatch(cleanup, /\u2014/);
});

test('fleet profiles resolve shared instructions', () => {
  const {layers} = require('../../evals/fleet/run.cjs');
  for (const profile of ['candidate','guidance']) {
    const config = layers(profile);
    assert.equal(config.claude, '');
    assert(config.skills.includes(read(skills+'/shrimply-worktree/SKILL.md')));
  }
});
