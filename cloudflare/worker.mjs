const SITE_API = 'https://us-central1-investashrimp-5d9e5.cloudfunctions.net/readOnlyApi/api/integrations/v1/site-delegation/';
const PRIVATE_HEADERS = {
  'cache-control': 'no-store',
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};
const SITE_ROUTES = new Map([
  ['/api/sites-mcp/status', 'status'],
  ['/api/sites-mcp/pair', 'pair-complete'],
  ['/api/sites-mcp/revoke', 'revoke'],
]);

/** Fixed destinations preserve the existing Vercel proxies without exposing an open proxy. */
function getProxyRoute(url) {
  for (const [prefix, origin, route] of [
    ['/firebase-auth/identitytoolkit', 'https://identitytoolkit.googleapis.com', 'firebase-auth'],
    ['/firebase-auth/securetoken', 'https://securetoken.googleapis.com', 'firebase-token-refresh'],
  ]) {
    if (url.pathname === prefix || url.pathname.startsWith(prefix + '/')) {
      const target = new URL(origin);
      target.pathname = url.pathname.slice(prefix.length) || '/';
      target.search = url.search;
      return { target, route };
    }
  }
  const siteRoute = SITE_ROUTES.get(url.pathname);
  if (siteRoute) {
    const target = new URL(SITE_API + siteRoute);
    target.search = url.search;
    return { target, route: `sites-${siteRoute}` };
  }
  return null;
}

export function getProxyTarget(url) {
  return getProxyRoute(url)?.target ?? null;
}

function logProxyFailure(route, status, startedAt, outcome) {
  console.warn({ route, status, upstreamMs: Math.round(performance.now() - startedAt), outcome });
}

export async function handleRequest(request, env, upstreamFetch = fetch) {
  const url = new URL(request.url);
  const proxy = getProxyRoute(url);
  if (proxy) {
    const { target, route } = proxy;
    const forwarded = new Request(target, request);
    // These backends authenticate with body tokens, Bearer tokens or signed headers, not site cookies.
    for (const name of ['host', 'cookie', 'cf-access-jwt-assertion']) forwarded.headers.delete(name);
    forwarded.headers.set('cache-control', 'no-store');
    const startedAt = performance.now();
    let upstream;
    let response;
    try {
      upstream = await upstreamFetch(forwarded, { redirect: 'manual' });
      response = new Response(upstream.body, upstream);
      for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
    } catch {
      logProxyFailure(route, 502, startedAt, upstream ? 'response_failed' : 'fetch_failed');
      return Response.json({ error: { code: 502, message: 'Upstream service unavailable.' } }, { status: 502, headers: PRIVATE_HEADERS });
    }
    if (response.status >= 500) logProxyFailure(route, response.status, startedAt, 'upstream_error');
    return response;
  }
  if (url.pathname.startsWith('/firebase-auth/') || url.pathname.startsWith('/api/sites-mcp/')) {
    return Response.json({ error: 'Not found' }, { status: 404, headers: PRIVATE_HEADERS });
  }
  return env.ASSETS.fetch(request);
}

export default { fetch: (request, env) => handleRequest(request, env) };
