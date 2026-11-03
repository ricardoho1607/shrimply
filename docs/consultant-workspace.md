# Consultant workspace

Branch: `codex/consultant-workspace`. No production deployment has been made.

## Using the workspace

New users can choose Consultant during setup. They land in My clients without creating a farm. Existing owners and staff can open Consultant workspace from their sidebar and retain their normal company membership.

Owners open Consultant workspace → Access to invite an email, approve a request, select pond records, change permissions, or revoke access. Invitations appear in the invited user's workspace; they are not emailed. Invitations and requests expire after seven days. Consultants can request access to a public, searchable company using its name prefix (including its original capitalization).

The overview shows companies, active ponds, readings needing review, overdue records, and follow-ups. Water, Growth, and Feeding views show dates beside readings. Missing data stays missing. Review flags use targets set by the farm, not a diagnosis. Oxygen is the lower recorded morning/evening value; pH uses evening when available, otherwise morning.

Consultants can pin ponds, inspect history, compare up to four ponds on web or two on mobile, and align records by culture day or calendar date. Advice starts as a private draft or can be shared with the farm. Shared advice cannot become private again. Owners can acknowledge advice and record an outcome; only its author can change the original observation and recommendation. Completing a follow-up requires an outcome.

Finance, CSV export, and Orson are separate owner-controlled permissions, off by default. Finance shows only entries directly assigned to approved ponds, with shared costs excluded. Orson reads one approved pond's operational evidence and consumes that farm's existing allowance. It cannot edit records. CSV includes operational history with company and pond attribution.

## Access and data model

- `consultantAccess`: one server-managed grant per company and consultant. It does not change `users.companyId`, staff role, or team membership.
- `consultantInvitations`: normalized email-bound invitations and requests.
- `consultantPreferences`: per-user watchlist.
- `consultantCompanies`: summary backfill marker and owner review targets.
- `companies/{companyId}/consultantPonds`: sanitized summaries, refreshed from current pond documents by `refreshConsultantPond`.
- `companies/{companyId}/consultantNotes`: private/shared advice with author, version, follow-up date, status, and outcome.

Clients cannot directly read or write these collections. The callable service checks identity, suspension, company, pond scope, and permission. Mutations recheck access inside transactions. Reads recheck the grant before returning, including after an AI response. No raw pond documents or private supplier/cost fields are returned through operational views.

Screens keep consultant data in memory and refresh every 60 seconds while active. Revocation blocks new server requests immediately; an already-visible screen clears on the next refresh or denied request. Downloaded exports cannot be recalled. Selecting specific pond records grants access to those records; new records/cycles need approval. All-pond access includes future records.

## Bounds

Clients are paged in groups of 12. Counts and watchlists reflect the current page. All-pond scope supports up to 2,000 pond records per company; selected scope supports 200. History loads in 90-record pages; comparisons show up to 30 aligned rows from the first page. Exports load all pages and recheck access before download. Notes include every open/acknowledged follow-up (up to 2,000) plus the latest 200 notes. Finance shows at most 100 expenses and 100 revenues, with a truncation label. English workspace labels are currently shared by both apps.

## Local verification

Requires the repository's Node dependencies and Java 21 for Firestore.

```sh
npm run test:consultants
npm run test:consultants:emulator
npx tsc --noEmit
cd web && npx tsc --noEmit
```

The emulator tests use a disposable `demo-shrimply-agent` database and clear it between tests. Do not run them against an active demo session whose data you need to retain.

For a browser demo:

```sh
node scripts/consultants/prepare-emulator.cjs
npx firebase emulators:start --project demo-shrimply-agent --config firebase.consultants-test.json --only auth,firestore,functions
# In another terminal:
FIRESTORE_EMULATOR_HOST=127.0.0.1:8187 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node scripts/consultants/seed-emulator.cjs
cd web
NEXT_PUBLIC_ORSON_LOCAL_EMULATORS=true npm run dev -- --port 3017
```

Fictional accounts: `consultant-demo@example.invalid` and `owner-demo@example.invalid`, password `Local-consultant-123!`. The harness disables paid AI and uses no production secrets. Do not deploy the emulator wrapper.

## Release requirements

Deploy the changed Firestore rules and public-profile search index, then the three new Functions (`consultantWorkspace`, `consultantInsights`, `refreshConsultantPond`) and existing Functions affected by the shared Orson quota/safety extraction. The insights function uses the existing `MODEL_API_KEY` secret. Deploy the web build and publish the authorized mobile release only after the normal release gate. No data migration or destructive backfill is required; sanitized summaries initialize on first use.

Before release, check the native screen, keyboard, and CSV share sheet on a device. Paid AI output needs a controlled live check; local tests cover permission, quota, and post-response revocation with a stubbed provider.

## Verification recorded on 2026-10-27

- 10 consultant policy, quota-date, and function-export checks passed.
- 22 Firestore/service/AI-safety emulator checks passed, including consultant signup, cross-company isolation, scope changes, revocation, private drafts, and stale AI responses.
- Root and web TypeScript checks and lint for the new screens/shared code passed.
- Android JavaScript export and the web production build with webpack passed.
- Browser checks used fictional emulator data: consultant login, three-company overview, cross-company comparison, scoped details, private draft, sharing, owner access controls, and completing advice with an outcome.
- The broader suite is not green. Running it against an untouched snapshot of the starting commit confirmed existing failures. The additional failure caused by moving the quota helper was fixed by pointing its check at the extracted module. No production release checks or device tests are claimed.
