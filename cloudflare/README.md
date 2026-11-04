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

Production pushes to `v4.1` use Cloudflare Workers Builds. Other branches do not publish to production. The saved PUSHALL/PUSHWEB instructions and workflow journal use Cloudflare. PUSHALL deploys affected Firebase targets before pushing, then waits for the exact-commit web build and publishes the Android OTA. PUSHWEB releases the web only. Vercel automatic builds remain disabled.

### Hosted build settings

- Repository: `ricardoho1607/shrimply`; Worker: `shrimply-web`; production branch: `v4.1`; root: `/`.
- Build: `npm ci && npm --prefix web ci && npm run cloudflare:build`.
- Deploy: `npx wrangler@4.157.0 deploy --config cloudflare/wrangler.jsonc && npm run cloudflare:verify`.
- Node: `.nvmrc` (24.19.0). Set `SKIP_DEPENDENCY_INSTALL=1` so the explicit installs run once. Enable build caching; disable preview builds to avoid unnecessary builds.
- Copy only the existing public web build settings (Google Places browser key and App Check site key where used). Do not copy backend secrets, Firebase admin credentials, user login sessions or Wrangler OAuth credentials.
- Build failures stop publication. Post-deploy verification marks the build failed if the live site is wrong; it does not automatically roll back an already deployed version.
- Every build runs Android signing/identity checks, Worker/proxy and workflow regression tests, existing web permission tests, and the normal Next.js type/build checks. It stages public assets only and publishes `/deployment.json` containing the Git commit and clean-tree status. No private values are written into this metadata.
- Watch paths may exclude `docs/*`, `output/*`, `tmp/*`, and `.agents/*` to save build minutes. Keep all source paths included because web imports shared, app/PDF, assets, and functions/shared contracts. Empty commits intentionally trigger a build.

Run `npm run cloudflare:build` locally with the same Node version, then use `npm run cloudflare:verify` after the corresponding committed version has deployed. Verify the Cloudflare build and active version match the exact pushed SHA. Do not manually deploy again when the automatic build succeeds. Keep Firebase runtime/data changes and Android OTA in their separate authorized release stages.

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
