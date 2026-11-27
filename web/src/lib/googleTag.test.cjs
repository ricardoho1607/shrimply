const assert = require('node:assert/strict');
const { test } = require('node:test');
require('../../../scripts/register-typescript.cjs');
const { trackSignUp } = require('./googleTag.ts');

test('email and Google sign-ups send the conversion to the configured Google Ads action', (t) => {
  const gtag = t.mock.fn();
  globalThis.window = { gtag };
  t.after(() => { delete globalThis.window; });

  for (const method of ['email', 'Google']) {
    trackSignUp(method);
    assert.deepEqual(gtag.mock.calls.map(({ arguments: args }) => args), [
      ['event', 'sign_up', { method, send_to: 'AW-18596022770' }],
      ['event', 'conversion', { send_to: 'AW-18596022770/-niqCJbMw78dEPKTo6NF' }],
    ]);
    gtag.mock.resetCalls();
  }
});
