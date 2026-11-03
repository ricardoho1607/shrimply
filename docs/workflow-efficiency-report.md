# Workflow efficiency changes — 3 November 2026

Only coding, validation and release bookkeeping changed. No web/app feature code, Firebase
configuration, deployment configuration, global model settings or external coding wrapper
changed. No commit, push, deployment or OTA update was performed. Direct implementation was
used after the user asked to stop using the hybrid coding router.

## Implemented

- `npm run workflow -- doctor`: local Node/npm/Git preflight, matching Node on child PATH,
  and a repository `.nvmrc` pinned to the existing Node 24.19.0 installation.
- `npm run workflow -- check …`: named local checks and explicit targeted test files, bounded
  terminal output and duration records. No arbitrary shell commands or automatic installs.
- Conservative success reuse for the new standard-library-only workflow test suite. The
  fingerprint covers its input inventory/content, runner, command, runtime binary, environment
  and lockfiles. Environment values are hashed, never saved. Mandatory gates, app tests,
  emulator/live checks and uncertain scopes do not reuse success.
- A private ignored release journal tied to mode, base, branch, source snapshot and exact
  commit. It validates intended commit scope, ordered stages and typed verification evidence,
  reports the next unfinished stage, archives explicitly replaced records, and rejects stale,
  malformed or mismatched records. Fresh gate and final verification expire after 15 minutes.
- Existing release destinations and restrictions remain: Vercel `out` and the exact custom
  domain; affected Firebase targets only for PUSHALL; production Android-only OTA for PUSHALL;
  no Firebase/OTA for PUSHWEB. Unsupported Firebase configuration needs manual target planning.
- Test group timings, explicit serial/parallel modes, a shared worker budget and interruption
  cleanup. Discovery, TypeScript preload and both test groups remain intact.
- Versioned usage guidance and concise local AGENTS/compact-gate instructions for narrower
  checks, smaller handoffs, fresh mandatory gates and resuming verified release stages.

The release journal automates bookkeeping, not cloud operations. The authorized coordinator
still performs Git/deployment commands and independently verifies remote results. A recorded
stage is not an independent attestation and must not be treated as proof of production state.

## Measurements on this Mac

| Measurement | Result | Meaning |
| --- | --- | --- |
| Original full test runner | 20.1 seconds; 1,656 tests; 32 failures | Baseline before changes |
| Same intermediate inventory, serial groups | 22.2 seconds | Includes 13 new workflow tests |
| Same intermediate inventory, parallel groups | 28.5 seconds | Slower; therefore serial remains the default |
| Full-suite comparison | 22.6 seconds; 1,671 tests; 32 failures | All 15 workflow tests present in this run pass; original failures remain |
| Eligible workflow check, first run | 4.371 seconds total | Actual execution, including fingerprint overhead |
| Same eligible check, unchanged inputs | 0.119 seconds total | Reused success; about 97% less time for this repeated check only |

These are local samples, not a general performance claim. The new safety tests add work to
the full suite. Full-suite time was not reduced. No overall AI-token or financial savings
have been measured. Release resumption can avoid repeating completed stages, but its production
time savings have not yet been measured in an authorized release.

## Verification and additional findings

The final targeted suite has 16 passing workflow tests, including a final guard against an
empty test inventory accidentally triggering full-repository discovery. The full-suite timing
above was captured before that last guard test was added. The tests cover unchanged reuse,
invalidation on additions/deletions/environment
changes, failures, interrupted runs, mandatory checks always running, corrupt/symlinked state,
write locking, exact commit binding, deletions, branch/scope changes, stage order, required
evidence, release mode restrictions, Firebase targets, stale gates, worker limits and process
cleanup. Targeted ESLint and `git diff --check` passed. Doctor and handoff ran successfully.

Baseline and final full-suite runs both report 27 app/backend failures and 5 web failures.
The same failing cases remain. They were not hidden, skipped, weakened or fixed as part of
this workflow-only change. The affected test files are:

- `app/dailyOperationsDate.test.cjs`
- `app/store/cycleTechnicianAssignment.test.cjs`
- `functions/functionExports.test.js`
- `functions/labReportSecurity.test.js`
- `functions/shared/orsonDecisionTools.test.js`
- `functions/shared/orsonNitrogenSafety.test.js`
- `scripts/typescript-self-tests.cjs`
- `shared/sop/uiCopy.test.cjs`
- `web/src/app/dashboard/water/waterQualityUi.test.cjs`
- `web/src/components/landing/publicTheme.test.mjs`
- `web/src/hooks/sopWorkspaceRefresh.test.cjs`

Two extra issues were addressed while implementing: missing Node in the coordinator's shell
PATH, and Node's inherited test context causing nested test commands to skip execution.
Child commands now receive the selected Node PATH and clear the inherited test-runner marker.

Usage and evidence examples: [coding-release-workflow.md](coding-release-workflow.md).
