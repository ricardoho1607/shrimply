const SITE_API = 'https://us-central1-investashrimp-5d9e5.cloudfunctions.net/readOnlyApi/api/integrations/v1/site-delegation/';
const PRIVATE_HEADERS = { 'cache-control': 'no-store', 'strict-transport-security': 'max-age=63072000' };
const SITE_ROUTES = new Map([
  ['/api/sites-mcp/status', 'status'],
  ['/api/sites-mcp/pair', 'pair-complete'],
  ['/api/sites-mcp/revoke', 'revoke'],
]);

/** Fixed destinations preserve the existing Vercel proxies without exposing an open proxy. */
export function getProxyTarget(url) {
  for (const [prefix, origin] of [
    ['/firebase-auth/identitytoolkit', 'https://identitytoolkit.googleapis.com'],
    ['/firebase-auth/securetoken', 'https://securetoken.googleapis.com'],
  ]) {
    if (url.pathname === prefix || url.pathname.startsWith(prefix + '/')) {
      const target = new URL(origin);
      target.pathname = url.pathname.slice(prefix.length) || '/';
      target.search = url.search;
      return target;
    }
  }
  const route = SITE_ROUTES.get(url.pathname);
  if (route) {
    const target = new URL(SITE_API + route);
    target.search = url.search;
    return target;
  }
  return null;
}

export async function handleRequest(request, env, upstreamFetch = fetch) {
  const url = new URL(request.url);
  const target = getProxyTarget(url);
  if (target) {
    const forwarded = new Request(target, request);
    // These backends authenticate with body tokens, Bearer tokens or signed headers, not site cookies.
    for (const name of ['host', 'cookie', 'cf-access-jwt-assertion']) forwarded.headers.delete(name);
    forwarded.headers.set('cache-control', 'no-store');
    try {
      const upstream = await upstreamFetch(forwarded, { redirect: 'manual' });
      const response = new Response(upstream.body, upstream);
      for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
      return response;
    } catch {
      return Response.json({ error: { code: 502, message: 'Upstream service unavailable.' } }, { status: 502, headers: PRIVATE_HEADERS });
    }
  }
  if (url.pathname.startsWith('/firebase-auth/') || url.pathname.startsWith('/api/sites-mcp/')) {
    return Response.json({ error: 'Not found' }, { status: 404, headers: PRIVATE_HEADERS });
  }
  return env.ASSETS.fetch(request);
}

export default { fetch: (request, env) => handleRequest(request, env) };
