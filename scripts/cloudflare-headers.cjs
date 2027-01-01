function buildHeaders(config) {
  const routes = new Map([
    ['/*', new Map([
      ['Strict-Transport-Security', 'max-age=63072000'],
      ['X-Content-Type-Options', 'nosniff'],
      ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ])],
    ['/deployment.json', new Map([['Cache-Control', 'no-store']])],
    // Next gives these assets content/version identifiers; HTML and APIs stay fresh.
    ['/_next/static/*', new Map([['Cache-Control', 'public, max-age=31536000, immutable']])],
    ['/resources/optimized/*', new Map([['Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000']])],
    ['/assets/*', new Map([['Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000']])],
    ['/resources/images/*', new Map([['Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000']])],
    ['/pdf/*', new Map([['Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000']])],
    ['/search-index/*', new Map([['Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400']])],
  ]);
  for (const rule of config.headers) {
    const patterns = rule.source.endsWith('/:path*')
      ? [rule.source.replace(/\/:path\*$/, ''), rule.source.replace(/\/:path\*$/, '/*')]
      : [rule.source];
    for (const pattern of patterns) {
      if (pattern.includes(':')) throw Error('Unsupported header route; translate it before staging.');
      const values = routes.get(pattern) || new Map();
      for (const header of rule.headers) values.set(header.key, header.value);
      routes.set(pattern, values);
    }
  }
  return { text: [...routes].map(([pattern, values]) => pattern + '\n' + [...values].map(([key, value]) => `  ${key}: ${value}`).join('\n')).join('\n\n') + '\n', count: routes.size };
}
module.exports = { buildHeaders };
