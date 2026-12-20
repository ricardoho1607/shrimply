# Consultant workspace

Local branch `codex/consultant-dashboard` continues the consultant work from `codex/consultant-workspace` on `v4.5` at `6d4993c3`. No production deployment has been made.

## Using the workspace

New users can choose Consultant during setup. They land in My farms without creating a farm. Existing owners and staff can open Consultant workspace from their sidebar and retain their normal company membership.

Owners open Consultant workspace → Access to invite an email, approve a request, select pond records, change permissions, or revoke access. Invitations appear in the invited user's workspace; they are not emailed. Invitations and requests expire after seven days. Consultants can request access to a public, searchable company using its name prefix (including its original capitalization).

Farms lists approved farms with their recorded farm type, active pond and block counts, review flags and overdue records. Select a farm to see all approved active ponds, then choose a block or an individual pond. Attention lists flagged and overdue ponds across the current page. Ponds without a block remain visible. Review counts and overdue counts can overlap. Water, Growth, and Feeding views show dates beside readings. Missing data stays missing. Review flags combine farm targets with the regular pond warnings. Each pond shows up to two badges and a count of additional findings. Open a pond for every current warning, its date and the suggested check. Active lab alerts show the report type and sample date. Pond detail includes the published finding, up to two key risks and the first recommendation. The recap shows the recommendation under Next actions. The model receives the lab type, severity and date without the lab text. Performance and data gaps are labeled separately. Oxygen is the lower recorded morning/evening value; pH uses evening when available, otherwise morning.

Open an approved pond and select **Lab results** to see confirmed, processed samples for its current cycle. The latest sample opens first. Expand older samples for their measurements and findings. The Previous column compares the preceding loaded date of the same report type when the test, unit and basis match. Load older samples to extend the comparison. Status and recommendations belong to the sample date. This read-only view uses the existing pond grant. It does not share source PDFs, other ponds’ rows or private notes. Opening it uses no Orson allowance.

Consultants can pin ponds, inspect history, compare up to four ponds on web or two on mobile, and align records by culture day or calendar date. Advice starts as a private draft or can be shared with the farm. Shared advice cannot become private again. Owners can acknowledge advice and record an outcome; only its author can change the original observation and recommendation. Completing a follow-up requires an outcome.

Finance, CSV export, and Orson are separate owner-controlled permissions, off by default. Finance shows only entries directly assigned to approved ponds, with shared costs excluded. Orson can answer questions about one approved pond or recap one selected block. Each request uses one chat from that farm's existing allowance. Recaps check current block membership on the server and cover only approved active ponds. The model receives block totals, the farm targets and dated details for up to 30 flagged ponds, with the number omitted. The pop-up lists next actions for all approved active ponds in the block, even beyond the 30-pond summary limit. It groups identical checks and puts critical checks first. Reopening an unchanged result uses no extra chat. Changing the block clears its recap. A farm-wide recap and a recap of unassigned ponds are unavailable. It cannot edit records. CSV includes operational history with company and pond attribution.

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

Fictional accounts: `consultant-demo@example.invalid` and `owner-demo@example.invalid`, password `Local-consultant-123!`. The harness uses a labeled simulated recap and no production secrets. Use Blue Farm, then North, to see low oxygen, a plankton lab warning and the recap actions. Open Pond 2 and select Lab results for a comparison of the fictional plankton and water quality samples. Do not deploy the emulator wrapper.

## Release requirements

Deploy the changed Firestore rules and public-profile search index, then the three new Functions (`consultantWorkspace`, `consultantInsights`, `refreshConsultantPond`) and existing Functions affected by the shared AI safety change. The insights function uses the existing `GEMINI_API_KEY` secret and current Orson usage limits. Deploy the web build and publish the authorized mobile release only after the normal release gate. No data migration or destructive backfill is required; sanitized summaries initialize on first use.

Before release, check the native screen, keyboard, and CSV share sheet on a device. Paid AI output needs a controlled live check; local tests cover permission, quota, and post-response revocation with a stubbed provider.
