const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
require('./register-typescript.cjs');
const { readFeatureSource } = require('./read-feature-source.cjs');
const { loadModule } = require('./test-module.cjs');

test('plain JS helpers stay compiler-free until the first TypeScript import', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shrimply-preload-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const js = path.join(dir, 'plain.js');
  fs.writeFileSync(js, 'module.exports = require("example");');
  assert.equal(readFeatureSource(js), fs.readFileSync(js, 'utf8'));
  assert.equal(loadModule(js, { example: 42 }), 42);
  const compiler = require.resolve('typescript');
  assert.equal(Boolean(require.cache[compiler]), false);

  const typed = path.join(dir, 'typed.ts');
  fs.writeFileSync(typed, 'export const location: string = import.meta.url;');
  assert.equal(require(typed).location, pathToFileURL(require.resolve(typed)).href);
  assert.ok(require.cache[compiler]);
});
