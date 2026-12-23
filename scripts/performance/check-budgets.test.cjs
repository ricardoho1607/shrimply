const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { checkBudgets, PORTAL_ROUTES, PUBLIC_ROUTES } = require('./check-budgets.cjs');

test('performance gate accepts small builds and rejects oversized scripts and public HTML', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shrimply-budget-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '_next/static'), { recursive: true });
  const script = path.join(root, '_next/static/fixture.js'); fs.writeFileSync(script, 'console.log("fixture")');
  const legacyPolyfill = path.join(root, '_next/static/legacy-polyfill.js'); fs.writeFileSync(legacyPolyfill, crypto.randomBytes(500000).toString('hex'));
  for (const route of [...PORTAL_ROUTES, ...PUBLIC_ROUTES]) {
    const file = path.join(root, route === '/' ? 'index.html' : route.slice(1) + '.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '<script src="/_next/static/legacy-polyfill.js" noModule=""></script><script src="/_next/static/fixture.js"></script>');
  }
  assert.equal(checkBudgets(root).every(r => r.passed), true);
  fs.writeFileSync(script, crypto.randomBytes(800000).toString('hex'));
  assert.equal(checkBudgets(root).find(r => r.route === '/').passed, false);
  fs.writeFileSync(script, 'console.log("small")');
  fs.appendFileSync(path.join(root, 'resources.html'), crypto.randomBytes(150000).toString('hex'));
  assert.equal(checkBudgets(root).find(r => r.route === '/resources').passed, false);
  fs.writeFileSync(path.join(root, 'index.html'), '<html>Broken export with no JS</html>');
  assert.throws(() => checkBudgets(root), /No built JavaScript/);
});
