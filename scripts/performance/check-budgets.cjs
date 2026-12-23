// Check built assets before deployment; optionally check an Expo export too.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const PORTAL_ROUTES = ['/auth','/dashboard','/dashboard/ponds','/dashboard/feed','/dashboard/water','/dashboard/harvest','/dashboard/finance','/dashboard/inventory/feeds','/dashboard/inventory/assets','/dashboard/inventory/treatment-mixes','/dashboard/reports/financial','/dashboard/reports/shrimp','/dashboard/reports/daily-operations','/dashboard/reports/cycles','/dashboard/projections','/dashboard/ai','/dashboard/settings'];
const PUBLIC_ROUTES = ['/', '/id', '/th', '/vi', '/resources', '/id/resources', '/th/resources', '/vi/resources'];

function checkBudgets(root) {
  const sizes = new Map();
  const gzipSize = file => {
    if (!sizes.has(file)) sizes.set(file, zlib.gzipSync(fs.readFileSync(file)).length);
    return sizes.get(file);
  };
  return [...PORTAL_ROUTES, ...PUBLIC_ROUTES].map(route => {
    const file = path.join(root, route === '/' ? 'index.html' : route.slice(1) + '.html');
    const html = fs.readFileSync(file, 'utf8');
    const scripts = [...new Set(
      [...html.matchAll(/<script\b([^>]*)>/g)]
        .filter(m => !/\bnoModule\b/i.test(m[1]))
        .map(m => m[1].match(/\bsrc="([^"]+)"/)?.[1])
        .filter(src => src && src.startsWith('/_next/')),
    )];
    if (!scripts.length) throw Error(`No built JavaScript found for ${route}`);
    const jsBytes = scripts.reduce((sum, src) => sum + gzipSize(path.join(root, src)), 0);
    const isPublic = PUBLIC_ROUTES.includes(route);
    const jsLimit = isPublic ? 300000 : route === '/auth' ? 525000 : 700000;
    const htmlBytes = gzipSize(file);
    const htmlLimit = isPublic ? (route.endsWith('/resources') ? 130000 : 30000) : null;
    return { route, jsBytes, jsLimit, htmlBytes, htmlLimit, passed: jsBytes <= jsLimit && (htmlLimit === null || htmlBytes <= htmlLimit) };
  });
}

if (require.main === module) {
  const results = checkBudgets(path.resolve(process.argv[2] || 'web/out'));
  let failed = false;
  for (const r of results) if (!r.passed) { failed = true; console.error(`${r.route}: gzip JS ${r.jsBytes}/${r.jsLimit}; HTML ${r.htmlBytes}/${r.htmlLimit ?? 'unlimited'}`); }
  if (process.argv[3]) {
    const assets = path.resolve(process.argv[3], 'assets');
    const bytes = fs.readdirSync(assets).reduce((sum, file) => sum + fs.statSync(path.join(assets, file)).size, 0);
    if (bytes > 2500000) { console.error(`Native assets: ${bytes} bytes exceeds 2500000`); failed = true; }
  }
  if (failed) process.exitCode = 1;
  else console.log(`Performance budgets passed for ${PORTAL_ROUTES.length} portal and ${PUBLIC_ROUTES.length} public routes.`);
}
module.exports = { checkBudgets, PORTAL_ROUTES, PUBLIC_ROUTES };
