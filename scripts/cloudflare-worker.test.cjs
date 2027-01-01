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
  const globalHeaders = text.split('\n\n')[0].split('\n');
  assert.equal(globalHeaders[0], '/*');
  assert.ok(globalHeaders.includes('  X-Content-Type-Options: nosniff'));
  assert.ok(globalHeaders.includes('  Referrer-Policy: strict-origin-when-cross-origin'));
  const immutableBlocks = text.trim().split(/\n\n/).filter(block => block.includes('immutable'));
  assert.equal(immutableBlocks.length, 1);
  assert.ok(immutableBlocks[0].startsWith('/_next/static/*\n'));
  assert.match(text, /\/resources\/optimized\/\*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000\n/);
  assert.match(text, /\/assets\/\*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000/);
  assert.match(text, /\/resources\/images\/\*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000/);
  assert.match(text, /\/pdf\/\*\n  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000/);
  assert.match(text, /\/search-index\/\*\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400/);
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
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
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

test('unknown API paths cannot become an open proxy', async () => {
  const { getProxyTarget, handleRequest } = await worker;
  for (const pathname of ['/firebase-auth/unknown', '/api/sites-mcp/unknown', '/?url=https://example.invalid']) assert.equal(getProxyTarget(new URL(`https://preview.example${pathname}`)), null);
  const constrained = getProxyTarget(new URL('https://preview.example/firebase-auth/identitytoolkit//example.invalid/secret'));
  assert.equal(constrained.hostname, 'identitytoolkit.googleapis.com');
  let fetched = false;
  const missing = await handleRequest(new Request('https://preview.example/api/sites-mcp/unknown'), {}, async () => { fetched = true; });
  assert.equal(missing.status, 404); assert.equal(fetched, false);
});

test('proxy warnings distinguish upstream failures and contain only approved fields', async (t) => {
  const { handleRequest } = await worker;
  const warn = t.mock.method(console, 'warn', () => {});
  const upstreamError = await handleRequest(
    new Request('https://preview.example/firebase-auth/securetoken/v1/fixture-path?key=fixture-query', {
      method: 'POST',
      headers: { authorization: 'Bearer fixture-header' },
      body: 'refresh_token=fixture-body',
    }),
    {},
    async () => new Response('fixture-upstream-body', { status: 502 }),
  );
  assert.equal(upstreamError.status, 502);
  assert.equal(upstreamError.headers.get('cache-control'), 'no-store');
  assert.equal(await upstreamError.text(), 'fixture-upstream-body');

  const sitesRequest = new Request('https://preview.example/api/sites-mcp/status');
  const failure = await handleRequest(sitesRequest, {}, async () => { throw Error('fixture-private-token'); });
  assert.equal(failure.status, 502);
  assert.ok(!(await failure.text()).includes('fixture-private-token'));

  const lockedResponse = new Response('fixture-locked-body');
  const reader = lockedResponse.body.getReader();
  const responseFailure = await handleRequest(sitesRequest, {}, async () => lockedResponse);
  reader.releaseLock();
  assert.equal(responseFailure.status, 502);

  const rejection = await handleRequest(sitesRequest, {}, async () => new Response(null, { status: 401 }));
  assert.equal(rejection.status, 401);

  const fields = warn.mock.calls.map(({ arguments: [entry, ...extraArguments] }) => {
    assert.deepEqual(extraArguments, []);
    const { upstreamMs, ...details } = entry;
    assert.ok(Number.isInteger(upstreamMs) && upstreamMs >= 0);
    return details;
  });
  assert.deepEqual(fields, [
    { route: 'firebase-token-refresh', status: 502, outcome: 'upstream_error' },
    { route: 'sites-status', status: 502, outcome: 'fetch_failed' },
    { route: 'sites-status', status: 502, outcome: 'response_failed' },
  ]);
});

test('Workers Logs redact request queries and disable automatic request logs and traces', () => {
  const { observability } = JSON.parse(fs.readFileSync(path.join(__dirname, '../cloudflare/wrangler.jsonc'), 'utf8'));
  assert.equal(observability.enabled, true);
  assert.equal(observability.redact_query_string, true);
  assert.equal(observability.logs.enabled, true);
  assert.equal(observability.logs.invocation_logs, false);
  assert.equal(observability.traces.enabled, false);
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
