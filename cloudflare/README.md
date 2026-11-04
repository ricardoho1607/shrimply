# Cloudflare migration

This serves Shrimply's existing Next.js static export with Workers Static Assets. Firebase remains the backend. The Worker only proxies the five existing Firebase-auth/Sites API routes; normal pages and files use the asset service directly.

The configuration targets Shrimply’s Cloudflare account and routes only `www.shrimplytech.com/*`, with a workers.dev URL also enabled. The apex redirect is managed as a zone rule. The preview was tested before adding the live domain; keep the old Vercel deployment available during cutover.

## Prepare and check

From the repository root, with the Node version in `.nvmrc`:

```sh
npm --prefix web run build
node scripts/prepare-cloudflare.cjs
node --test scripts/cloudflare-worker.test.cjs
npx wrangler@4.157.0 deploy --config cloudflare/wrangler.jsonc --dry-run
```

The preparation script creates `output/cloudflare/site` from `web/out`. It copies public build files only, checks Cloudflare's free-plan file limits, and translates the existing `vercel.json` page headers into `_headers`. It also preserves Vercel's previous two-year HTTPS policy (HSTS) on static and proxy responses. It never copies environment files or backend source. No new root package dependency is needed.

## Preview

```sh
npx wrangler@4.157.0 dev --config cloudflare/wrangler.jsonc --local
npx wrangler@4.157.0 whoami
npx wrangler@4.157.0 login --scopes account:read user:read workers_scripts:write workers_routes:write zone:read
npx wrangler@4.157.0 deploy --config cloudflare/wrangler.jsonc
```

Use browser OAuth for login. Confirm the account ID before deploying, and check whether an existing Worker already uses the configured name. Do not use a temporary Cloudflare account. The final deploy command creates or updates a public workers.dev preview.

Test public pages in all languages, article search, missing-page status, clean URLs, dashboard redirects, private-page noindex headers, email login/token refresh, Google login, and the Sites integration. A preview host may need to be added as an exact Firebase authorized domain for Google sign-in; the current production domain is already authorized. Do not broaden domain allowlists with a generic workers.dev domain.

## Production cutover

Keep Vercel active until the Cloudflare preview passes. Inspect the live DNS records and registrar first. Then activate the intended website route with a proxied DNS record, preserve mail/verification records, and retain the existing apex-to-www redirect using a Cloudflare zone redirect rule. Proxied placeholder A records can use `192.0.2.1`; the Worker and redirect rule handle requests without an external origin. The Worker configuration deliberately does not route every static request through code. Verify the live website, login, chat, finance and reports after changing the website DNS. Keep the old Vercel deployment available for rollback until the migration is confirmed.

For automatic builds, keep the existing root/web dependency installs and web build, then run the preparation script and the pinned Wrangler deployment command. Copy only required public build settings into Cloudflare; Firebase server secrets remain in Firebase. Rebuild after changing frontend environment settings.

## Live setup and future releases

The November 4, 2026 migration serves `https://www.shrimplytech.com` from Worker `shrimply-web` in account `d54c227204771100a474a5b0117d7e93`. Both website DNS records are proxied A records pointing to `192.0.2.1`. The nine email/verification records were preserved.

The enabled zone redirect rule **Shrimply canonical HTTPS and www** uses:

```text
(http.host eq "shrimplytech.com") or (http.host eq "www.shrimplytech.com" and starts_with(http.request.full_uri, "http://"))
```

It sends a 301 to `concat("https://www.shrimplytech.com", http.request.uri.path)` and preserves the query string. The Worker route serves HTTPS www traffic without a Vercel origin.

Future website releases require the prepare/check steps above, followed by `npx wrangler@4.157.0 deploy --config cloudflare/wrangler.jsonc`, and live-domain verification. A Git push alone does **not** update Cloudflare. Automatic Vercel Git deployments are disabled in `vercel.json` to avoid duplicate builds. The saved PUSHALL/PUSHWEB instructions still describe Vercel; deploying there alone no longer updates the live website. Firebase and Android release requirements still apply when relevant.

The existing Vercel deployment remains available for rollback. Restore apex A `76.76.21.21` and www CNAME `cname.vercel-dns-0.com`, both **DNS only**, to return website traffic to Vercel; leave all other records untouched. Re-enable `git.deploymentEnabled` if automatic Vercel releases are wanted again. DNS caches can take several minutes to update.

Verification evidence is stored locally under `output/cloudflare/`: before/after DNS snapshots, HTTP checks and screenshots. The signed-in dashboard, finance summary, financial-report screen, synced Orson chat screen, and resource search loaded successfully. No new chat message, financial entry, or notification was created. Fresh email/Google sign-in and PDF generation were not exercised; auth and refresh proxy requests were checked for correct forwarding and no-store responses.

## Official references

- [Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Selective Worker routing](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Clean URLs](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- [Static headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- [Redirects and proxy restrictions](https://developers.cloudflare.com/workers/static-assets/redirects/)
- [Asset limits](https://developers.cloudflare.com/workers/platform/limits/)
