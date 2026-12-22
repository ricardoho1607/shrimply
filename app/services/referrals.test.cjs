const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('../../scripts/test-module.cjs');

test('mobile requests only a personal summary and opens web referrals without sending personal data in the URL', async () => {
  const app = {};
  const response = { summary: { code: 'A123BC45EF', earned: 125000 }, minimum: 100000 };
  const service = loadModule('app/services/referrals.ts', {
    '../../config/firebase': app,
    'firebase/functions': {
      getFunctions: value => { assert.equal(value, app); return 'functions'; },
      httpsCallable: (functions, name) => {
        assert.equal(functions, 'functions');
        assert.equal(name, 'getReferralDashboard');
        return async input => {
          assert.equal(JSON.stringify(input), '{"view":"summary"}');
          return { data: response };
        };
      },
    },
  });
  assert.equal(await service.getReferralSummary(), response);
  assert.equal(service.WEB_REFERRALS_URL, 'https://www.shrimplytech.com/dashboard/settings?tab=referrals');
});

test('each supported language provides a share message with one code and the same commission rate', () => {
  const { translations } = require('../translations/index.ts');
  for (const { referrals } of Object.values(translations)) {
    const message = referrals.invitation.replaceAll('{{code}}', 'AB12345678');
    assert.match(message, /https:\/\/www\.shrimplytech\.com\/auth\/join\?ref=AB12345678$/);
    assert.doesNotMatch(message, /{{code}}/);
    assert.match(message, /20%/);
    assert.match(referrals.inviteOwner, /25%/);
    assert.match(referrals.invitation, /25%/);
    assert.match(referrals.invitation, /www\.shrimplytech\.com/);
    assert.match(referrals.rules, /\{\{amount\}\}/);
    assert.match(referrals.rules, /30/);
    assert.match(referrals.direct, /25%/);
    assert.match(referrals.second, /10%/);
    assert.match(referrals.third, /10%/);
    assert.notEqual(referrals.second, referrals.third);
    assert.ok(referrals.qualify && referrals.levels);
  }
});
