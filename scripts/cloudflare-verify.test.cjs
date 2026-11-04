const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyRelease } = require('./verify-cloudflare.cjs');
const commit = 'a'.repeat(40);
function request(overrides = {}) {
  return async url => {
    const path = new URL(url).pathname;
    if (path === '/deployment.json') return Response.json({ worker: 'shrimply-web', commit, dirty: false, ...overrides }, { headers: { server: 'cloudflare' } });
    if (new URL(url).hostname === 'shrimplytech.com') return new Response(null, { status: 301, headers: { location: 'https://www.shrimplytech.com/resources?release-check=1' } });
    return new Response(null, { status: path.startsWith('/api/') ? 401 : path.includes('missing') ? 404 : 200, headers: { server: 'cloudflare', 'strict-transport-security': 'max-age=63072000', 'x-robots-tag': 'noindex', 'cache-control': 'no-store' } });
  };
}
test('release verification checks the exact deployed commit, private routes and canonical redirect', async () => {
  assert.equal((await verifyRelease(commit, request())).checks.length, 5);
  await assert.rejects(verifyRelease(commit, request({ commit: 'b'.repeat(40) })), /pushed commit/);
  await assert.rejects(verifyRelease(commit, request({ dirty: true })), /pushed commit/);
  await assert.rejects(verifyRelease(commit, async () => new Response('old origin', { headers: { server: 'Vercel' } })), /Cloudflare/);
});
