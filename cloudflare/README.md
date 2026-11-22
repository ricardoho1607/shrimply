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

Production pushes to `v4.5` use the GitHub Actions workflow `.github/workflows/cloudflare.yml` to deploy to Cloudflare. Other branches do not publish to production. Creating the release branch alone skips the deploy job. The saved PUSHALL/PUSHWEB instructions and workflow journal use Cloudflare. PUSHALL deploys affected Firebase targets before pushing, confirms the exact-commit web run was accepted, and publishes/verifies the Android OTA while the web build continues. PUSHWEB checks and submits the web release only. Both return with the GitHub run URL/status without waiting for web completion. Vercel automatic builds remain disabled.

### Automatic GitHub Actions releases

- Repository: `ricardoho1607/shrimply` (private); production branch: `v4.5`; Worker: `shrimply-web`.
- Workflow: `.github/workflows/cloudflare.yml`, on production pushes or an explicit manual dispatch. It uses a standard `ubuntu-24.04` runner, pinned official checkout/setup-node/cache actions, `.nvmrc` (24.19.0), npm's dependency cache and `web/.next/cache`. The compiler-cache key includes the Node version, lockfiles, Next configuration and commit, with fallback to compatible earlier commits.
- Install: `npm ci && npm --prefix web ci && npm --prefix functions ci`; check/build: `npm run cloudflare:build`; deploy: pinned Wrangler 4.157.0; live checks: `npm run cloudflare:verify`. The backend install supplies the Firebase SDK needed by the revision regression test; npm caches downloads from all three lockfiles. The comparison workflow uses the same dependency installs.
- Deployment credentials and public browser build settings are encrypted secrets in the `cloudflare-production` GitHub environment. Its deployment branch policy allows only `v4.5`. The Cloudflare token has Workers Scripts edit for the Shrimply account and Zone read/Workers Routes edit only for shrimplytech.com. No backend secrets, Firebase admin credentials, login sessions or Wrangler OAuth credentials are stored in GitHub.
- The token is available only to the deploy step. Repository workflow permissions are contents-read only; checkout does not persist its GitHub credential. No pull-request/fork trigger receives deployment secrets.
- Builds are serialized so two releases do not deploy at the same time. Build failures stop publication. Post-deploy verification marks the run failed if the live site is wrong; it does not automatically roll back an already deployed version.
- Every build runs Android signing/identity checks, Worker/proxy, rollback, budget and workflow regression tests, existing web permission tests, and normal Next.js type/build checks. Size budgets cover 17 portal routes and 8 public routes. It stages public assets only and publishes `/deployment.json` containing the Git commit and clean-tree status. No private values are written into this metadata.
- Documentation/generated-output-only pushes skip builds (`docs/**`, `output/**`, `tmp/**`, `.agents/**`). All source paths stay included because the web app imports shared, app/PDF, assets and functions/shared contracts. For an explicit release of a docs-only commit, dispatch the workflow for `v4.5` and verify that exact SHA rather than reusing an older build's evidence.
- Cloudflare's native Git build connector is left disconnected, avoiding duplicate builds and its broader default build token. Vercel automatic builds also remain disabled.
- Standard GitHub Actions minutes for a private repository use the account's included allowance; they are not unlimited as they are for public repositories. No paid runner, hosting-plan upgrade or subscription was added. The deployment API token has no separate fee.

Run `npm run cloudflare:build` locally with the same Node version, then `npm run cloudflare:verify` after the corresponding committed version has deployed. Record an accepted run as pending handoff evidence, not a verified live release. Inspect the successful run's SHA and active Cloudflare version only when later recording completed deployment evidence. The workflow's console includes the Cloudflare version ID. Do not manually deploy a second time when the automatic run succeeds. Firebase runtime/data changes and Android OTA stay in their separate authorized release stages.

The existing Vercel deployment remains available for rollback. Restore apex A `76.76.21.21` and www CNAME `cname.vercel-dns-0.com`, both **DNS only**, to return website traffic to Vercel; leave all other records untouched. Re-enable `git.deploymentEnabled` if automatic Vercel releases are wanted again. DNS caches can take several minutes to update.

Verification evidence is stored locally under `output/cloudflare/`: before/after DNS snapshots, HTTP checks and screenshots. The signed-in dashboard, finance summary, financial-report screen, synced Orson chat screen, and resource search loaded successfully. No new chat message, financial entry, or notification was created. Fresh email/Google sign-in and PDF generation were not exercised; auth and refresh proxy requests were checked for correct forwarding and no-store responses.

## Performance and recovery

Only versioned `/_next/static/*` assets receive `public, max-age=31536000, immutable`. A normal repeat visit can reuse unchanged JavaScript/CSS without a freshness request. This does not reduce their first download size. HTML retains its normal freshness policy; release metadata and API responses stay uncached. `cloudflare:verify` checks the live static-asset header as well as release metadata and routes.

Cloudflare's free real-user monitoring was enabled globally on November 4, 2026. View it under the domain's **Speed → Real user monitoring**. Wait for enough comparable visits before drawing conclusions about page speed; small samples and different visitors are not a controlled before/after comparison.

The build rejects gzip JavaScript above 300,000 bytes on public routes, 525,000 on auth, and 700,000 on other checked portal routes. Public HTML limits are 30,000 bytes for homepages and 130,000 for resource indexes. These are regression limits, not download-size reductions. Run `node scripts/performance/check-budgets.cjs web/out` after building.

For a controlled build comparison, manually run **Compare cold and warm website builds** (`cloudflare-benchmark.yml`) on `v4.5`. It installs dependencies once, builds twice on the same runner, and prints the timings. The first build has no compiler cache; the second reuses it. Other warm-run effects can also affect timings. This workflow never deploys and only runs when explicitly dispatched. It uses standard GitHub Actions minutes.

To prepare a recovery, find a known-good version with `npx wrangler@4.157.0 deployments list --config cloudflare/wrangler.jsonc`, then inspect the guarded command:

```sh
npm run cloudflare:rollback -- KNOWN_GOOD_VERSION_ID --dry-run
```

When a rollback is intended, repeat without `--dry-run`. The helper accepts only an exact version UUID and the configured Shrimply Worker/account. It restores that version's Worker and static assets; Firebase data and backend code have separate release histories. Verify the active version, its expected `/deployment.json` commit, and key live pages afterward. `cloudflare:verify` requires a matching clean checkout and that checkout's expected policies, so it is not a generic check for an arbitrary older version. No live rollback is performed during helper tests.

## Official references

- [Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Selective Worker routing](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Clean URLs](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)
- [Static headers](https://developers.cloudflare.com/workers/static-assets/headers/)
- [Redirects and proxy restrictions](https://developers.cloudflare.com/workers/static-assets/redirects/)
- [Asset limits](https://developers.cloudflare.com/workers/platform/limits/)
