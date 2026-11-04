const { releaseMetadata } = require('./cloudflare-release.cjs');
const DOMAIN = 'https://www.shrimplytech.com';

async function verifyRelease(expected, request = fetch) {
  const response = await request(`${DOMAIN}/deployment.json?commit=${expected}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (response.status !== 200 || response.headers.get('server') !== 'cloudflare') throw Error('Live release metadata is not served by Cloudflare.');
  const release = await response.json();
  if (release.commit !== expected || release.dirty !== false || release.worker !== 'shrimply-web') throw Error('The live website does not match the clean pushed commit.');
  const checks = [];
  for (const [pathname, status] of [['/', 200], ['/resources', 200], ['/dashboard/finance', 200], ['/migration-verification-missing', 404], ['/api/sites-mcp/status', 401]]) {
    const r = await request(DOMAIN + pathname, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const ok = r.status === status && r.headers.get('server') === 'cloudflare'
      && r.headers.get('strict-transport-security') === 'max-age=63072000'
      && (!pathname.startsWith('/dashboard') || r.headers.get('x-robots-tag')?.includes('noindex'))
      && (!pathname.startsWith('/api/') || r.headers.get('cache-control') === 'no-store');
    if (!ok) throw Error(`Live check failed: ${pathname} (${r.status}).`);
    if (pathname === '/') {
      const html = await r.text();
      const assetPath = html.match(/<script[^>]+src="(\/_next\/static\/[^"?]+\.js)"/)?.[1];
      if (!assetPath) throw Error('Cannot identify a versioned static script for cache verification.');
      const asset = await request(DOMAIN + assetPath, { signal: AbortSignal.timeout(15000) });
      await asset.body?.cancel();
      if (asset.status !== 200 || asset.headers.get('cache-control') !== 'public, max-age=31536000, immutable') throw Error('Versioned static assets do not have the expected immutable cache policy.');
    } else await r.body?.cancel();
    checks.push({ path: pathname, status: r.status });
  }
  const redirect = await request('https://shrimplytech.com/resources?release-check=1', { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  await redirect.body?.cancel();
  if (redirect.status !== 301 || redirect.headers.get('location') !== `${DOMAIN}/resources?release-check=1`) throw Error('Canonical redirect lost its path or query.');
  return { commit: expected, domain: DOMAIN, checks, redirect: true, immutableAssets: true };
}

async function main() {
  const { commit, dirty } = releaseMetadata();
  if (dirty) throw Error('Verification requires a clean committed source tree.');
  // A newly published version can take a short time to reach every edge.
  for (let attempt = 0; ; attempt++) {
    try { console.log(JSON.stringify(await verifyRelease(commit), null, 2)); return; }
    catch (error) { if (attempt >= 5) throw error; await new Promise(resolve => setTimeout(resolve, 5000)); }
  }
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { verifyRelease };
