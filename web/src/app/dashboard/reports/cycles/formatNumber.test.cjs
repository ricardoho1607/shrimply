const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

// Load the page-local helper without importing Next or the dashboard data hooks.
const source = fs.readFileSync(path.join(__dirname, 'page.tsx'), 'utf8');
const page = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true);
const helper = page.statements.find(node =>
  ts.isFunctionDeclaration(node) && node.name?.text === 'createFormatNumber');
const compiled = ts.transpile(helper.getText(page), { target: ts.ScriptTarget.ES2020 });
const loadFactory = new Function('Intl', compiled + '\nreturn createFormatNumber;');

test('cycle report preserves browser formatting and reuses each precision within a render', () => {
  for (const locale of ['en-US', 'id-ID', 'th-TH', 'vi-VN', 'zh-CN', 'ar-EG', 'fr-FR']) {
    const created = [];
    const createFormatNumber = loadFactory({
      NumberFormat: class extends Intl.NumberFormat {
        constructor(requested, options) {
          assert.equal(requested, undefined);
          super(locale, options);
          created.push(options.maximumFractionDigits);
        }
      },
    });
    const formatNumber = createFormatNumber();
    assert.deepEqual(created, []);
    for (const value of [0, -0, 22, 88.326, 1.435, -1200.55, 1234567.891, NaN, Infinity]) {
      for (const digits of [undefined, 2, 0, 1]) {
        assert.equal(formatNumber(value, digits),
          value.toLocaleString(locale, { maximumFractionDigits: digits ?? 1 }));
      }
    }
    assert.deepEqual(created, [1, 2, 0]);
    createFormatNumber()(42);
    assert.deepEqual(created, [1, 2, 0, 1]);
  }
});
