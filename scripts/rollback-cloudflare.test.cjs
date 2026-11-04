const test = require('node:test');
const assert = require('node:assert/strict');
const { rollbackArgs } = require('./rollback-cloudflare.cjs');
test('rollback requires an explicit valid version and the exact production Worker/account', () => {
  const config = { name: 'shrimply-web', account_id: 'd54c227204771100a474a5b0117d7e93' };
  const version = '7526c56a-5d58-4968-a5b3-6f800c218dd9';
  const args = rollbackArgs(version, config);
  assert.ok(args.includes(version)); assert.ok(args.includes('cloudflare/wrangler.jsonc'));
  for (const invalid of ['', '--name=other-worker', 'latest']) assert.throws(() => rollbackArgs(invalid, config), /exact known-good/);
  assert.throws(() => rollbackArgs(version, { ...config, name: 'other' }), /Unexpected Worker/);
  assert.throws(() => rollbackArgs(version, { ...config, account_id: 'other' }), /Unexpected Worker/);
});
