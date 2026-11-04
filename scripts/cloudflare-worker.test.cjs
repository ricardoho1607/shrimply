const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const worker = import(pathToFileURL(path.join(__dirname, '../cloudflare/worker.mjs')));

test('only versioned static assets get immutable caching; release metadata and private pages retain their policies', () => {
  const { buildHeaders } = require('./cloudflare-headers.cjs');
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'), 'utf8'));
  const { text } = buildHeaders(config);
  const immutableBlocks = text.trim().split(/\n\n/).filter(block => block.includes('immutable'));
  assert.equal(immutableBlocks.length, 1);
  assert.ok(immutableBlocks[0].startsWith('/_next/static/*\n'));
  assert.match(text, /\/deployment\.json\n  Cache-Control: no-store/);
  assert.match(text, /\/dashboard\/\*\n  X-Robots-Tag: noindex/);
  assert.match(text, /\/auth\n  X-Robots-Tag: noindex/);
  assert.throws(() => buildHeaders({ headers: [{ source: '/:unsupported', headers: [] }] }), /Unsupported/);
});

test('Cloudflare keeps every existing proxy destination, including path and query strings', async () => {
  const { getProxyTarget } = await worker;
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'), 'utf8'));
  for (const route of config.rewrites) {
    const from = route.source.replace(':path*', 'v1/accounts:lookup');
    const to = route.destination.replace(':path*', 'v1/accounts:lookup');
    assert.equal(getProxyTarget(new URL(`https://preview.example${from}?key=public-test&x=1`)).href, `${to}?key=public-test&x=1`);
  }
});

test('proxy preserves private request bodies and auth headers without forwarding browser cookies', async () => {
  const { handleRequest } = await worker;
  let forwarded;
  const request = new Request('https://preview.example/api/sites-mcp/pair', { method: 'POST', body: JSON.stringify({ pairCode: 'fixture-code' }), headers: { authorization: 'Bearer fixture', 'content-type': 'application/json', cookie: 'private=fixture', 'cf-access-jwt-assertion': 'fixture-access' } });
  const response = await handleRequest(request, {}, async (incoming, options) => {
    forwarded = incoming;
    assert.equal(options.redirect, 'manual');
    assert.equal(await incoming.text(), JSON.stringify({ pairCode: 'fixture-code' }));
    return Response.json({ saved: true }, { status: 201, headers: { 'cache-control': 'public, max-age=3600' } });
  });
  assert.equal(forwarded.headers.get('authorization'), 'Bearer fixture');
  assert.equal(forwarded.headers.get('cookie'), null);
  assert.equal(forwarded.headers.get('cf-access-jwt-assertion'), null);
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('strict-transport-security'), 'max-age=63072000');
  assert.deepEqual(await response.json(), { saved: true });
});

test('token refresh and signed delegation headers keep their method and contents', async () => {
  const { handleRequest } = await worker;
  const request = new Request('https://preview.example/firebase-auth/securetoken/v1/token?key=fixture', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-site-signature': 'fixture-signature' }, body: 'grant_type=refresh_token&refresh_token=fixture' });
  await handleRequest(request, {}, async incoming => {
    assert.equal(incoming.url, 'https://securetoken.googleapis.com/v1/token?key=fixture');
    assert.equal(incoming.method, 'POST');
    assert.equal(incoming.headers.get('x-site-signature'), 'fixture-signature');
    assert.equal(await incoming.text(), 'grant_type=refresh_token&refresh_token=fixture');
    return new Response('{}');
  });
});

test('unknown API paths cannot become an open proxy; network errors reveal no private details', async () => {
  const { getProxyTarget, handleRequest } = await worker;
  for (const pathname of ['/firebase-auth/unknown', '/api/sites-mcp/unknown', '/?url=https://example.invalid']) assert.equal(getProxyTarget(new URL(`https://preview.example${pathname}`)), null);
  const constrained = getProxyTarget(new URL('https://preview.example/firebase-auth/identitytoolkit//example.invalid/secret'));
  assert.equal(constrained.hostname, 'identitytoolkit.googleapis.com');
  let fetched = false;
  const missing = await handleRequest(new Request('https://preview.example/api/sites-mcp/unknown'), {}, async () => { fetched = true; });
  assert.equal(missing.status, 404); assert.equal(fetched, false);
  const failure = await handleRequest(new Request('https://preview.example/api/sites-mcp/status'), {}, async () => { throw Error('fixture-private-token'); });
  assert.equal(failure.status, 502);
  assert.ok(!(await failure.text()).includes('fixture-private-token'));
});

test('static routes use the asset service and configuration limits Worker execution to proxy routes', async () => {
  const { handleRequest } = await worker;
  let served = false;
  const response = await handleRequest(new Request('https://preview.example/resources'), { ASSETS: { fetch: async () => { served = true; return new Response('static'); } } }, () => { throw Error('Unexpected proxy request'); });
  assert.equal(served, true); assert.equal(await response.text(), 'static');
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../cloudflare/wrangler.jsonc'), 'utf8'));
  assert.deepEqual(config.assets.run_worker_first, ['/firebase-auth/*', '/api/sites-mcp/*']);
  assert.equal(config.assets.html_handling, 'drop-trailing-slash');
  assert.equal(config.assets.not_found_handling, '404-page');
  assert.deepEqual(config.routes, [{ pattern: 'www.shrimplytech.com/*', zone_name: 'shrimplytech.com' }], 'Only the intended website domain may be moved');
});
