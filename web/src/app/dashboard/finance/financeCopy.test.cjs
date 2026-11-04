const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const source = fs.readFileSync(path.resolve(__dirname, '../../../hooks/useDashboardCopy.ts'), 'utf8');
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const moduleExports = {};
new Function('exports', 'require', output)(moduleExports, (name) => {
  if (name === '../../../shared/sop/copy') return { sopCopy: () => ({}) };
  return {};
});
const { getDashboardCopy, getFinanceBalanceMessage } = moduleExports;
const note = 'Recorded balance compares income with purchases and expenses. Use the P&L report for profit and Cash Flow for confirmed payments. New entries require a separate payment confirmation.';

test('finance copy covers each supported language and falls back to English', () => {
  for (const language of ['id', 'th', 'vi']) {
    const copy = getDashboardCopy(language);
    assert.notEqual(copy('Recorded balance'), 'Recorded balance');
    assert.notEqual(copy(note), note);
    for (const balance of [1, 0, -1, NaN]) {
      const message = getFinanceBalanceMessage(copy, balance, 7);
      assert.match(message, /7/);
      assert.notEqual(message, getFinanceBalanceMessage(getDashboardCopy('en'), balance, 7));
    }
  }
  assert.equal(getDashboardCopy('en')(note), note);
  assert.equal(getDashboardCopy('unknown')(note), note);
});

test('finance balance text handles positive, negative and unavailable totals', () => {
  const copy = getDashboardCopy('en');
  assert.match(getFinanceBalanceMessage(copy, 1, 2), /balance is positive/);
  assert.match(getFinanceBalanceMessage(copy, 0, 2), /balance is zero/);
  assert.match(getFinanceBalanceMessage(copy, -1, 2), /balance is negative/);
  for (const value of [NaN, Infinity, -Infinity]) {
    assert.match(getFinanceBalanceMessage(copy, value, 2), /balance is unavailable/);
  }
});
