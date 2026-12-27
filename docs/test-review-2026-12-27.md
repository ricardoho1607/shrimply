# Test review, 27 December 2026

## Test cleanup

Removed 25 of 2,022 test cases and trimmed 44 more. Kept 1,953, including all 64 flagged good tests. All 1,997 remaining cases passed in every final run.

| Local measurement | Baseline | First pass | Final |
| --- | ---: | ---: | ---: |
| Tests reported by `npm test` | 2,022 | 2,009 | 1,997 |
| Median of 10 full runs | 41.04 s | 32.22 s | 29.51 s |
| Total time for 10 runs | 407.93 s | 316.27 s | 284.80 s |
| Failed runs | 0/10 | 0/10 | 0/10 |

The measured median fell 28.1% from baseline. That includes changes to the runner and differences in machine load between batches. The timings do not isolate the effect of deleting 25 cases.

Each test file still runs in its own process. Workers now share compiled JavaScript for one run. Cloudflare and other release checks run in separate files so the slow Git fixtures can use more than one worker. The default remains up to four workers, with the app and web groups run in sequence.

## What changed

Four agents first reviewed 317 test files and one browser check. Four follow-up Astra reviews ran at medium effort, two at a time. The first pass removed 13 cases. The second removed another 12 and trimmed 38 more. Two emulator cases and three experiment cases also lost redundant checks. Those five are outside the counts for `npm test`.

| Removed | Reason and surviving coverage |
| ---: | --- |
| 5 | Register Orson, finance and harvest cases once. The focused Orson command still runs its four cases. The full suite also covers prediction snapshots. |
| 4 | Remove one mobile SOP source scan and three checks for a retired Sites MCP page. Keep redirects, offline replay, native runtime alignment and backend access controls. |
| 2 | Drop date implementation checks. Mobile and web daily report tests still exercise day changes, time zones and explicit dates. |
| 2 | Drop a test of Expo's parser and a page export check already enforced by the web build. Keep native project compatibility. |
| 7 | Remove checks for retired report logos, PDF notices, finance copy and icons, old pond control labels and the custom cursor. They only searched source text. |
| 4 | Remove duplicate plankton, sample date, sampling write and oxygen checks. Existing tests check both card locations, render pond dates and execute the save handler. The dashboard test now checks the rendered DO label alongside its measured value. |
| 1 | Remove a water draft test that assigned its own values, pushed to an unrelated array and read the same values back. It never simulated a snapshot reaching the form. |

The trims remove copied Orson display and selection logic, a harvest queue fixture never passed to the handler, redundant type checks, duplicate URL and concurrency assertions, and checks for exact import syntax. Tests still exercise confirmation, retry, save receipts, dose limits, permissions, data recovery and localized content. The removed fixtures gave no evidence about live snapshot updates or queued pond edits.

## GitHub timing

The 33 PRs in the review period had no recorded CI checks. The release job runs a subset of the suite. Across 76 successful releases the median install step took 83.5 seconds, versus 26.5 seconds for checks and the web build. The two workflows now install three independent lockfiles concurrently with `npm ci --prefer-offline`. Audits remain enabled and a failure in any install fails the step.

- The [same-source comparison](https://github.com/ricardoho1607/shrimply/actions/runs/52043278942) reduced median GitHub job time from **126.5 to 85 seconds** (32.8%). The two runs per method took 111 and 142 seconds with sequential installs, then 90 and 80 seconds with concurrent installs. Median install time fell from 88.5 to 36.5 seconds.
- A [separate first-pass benchmark](https://github.com/ricardoho1607/shrimply/actions/runs/52043587538) took 57 and 65 seconds, including installs of 23 and 19 seconds. Runner and cache differences can affect timings. Both benchmarks predate the second test cleanup. The installer was unchanged in that pass.

All six jobs used Ubuntu 24.04, the repository Node version, the existing cache setup, placeholder public settings and the real `npm run cloudflare:build`. Job time runs from start through cleanup. The temporary read-only workflow was removed after measurement. It did not deploy. Production release time after merge remains unknown.

## Failure history

For the 30 days ending 2026-12-27 at 02:09 UTC, 33 PRs (#6 through #38) covered 55 distinct commits. GitHub returned no PR check runs, commit statuses or PR-triggered Actions runs. There is no PR failure rate or PR wall time to report.

All 79 Actions runs were release pushes. The 76 successful runs took a median 169.5 seconds from creation to completion, including queue, deployment and verification. Two stale test failures out of 79 runs (2.5%) were deterministic. No random failure was confirmed.

| Failed release | Finding | Resolution |
| --- | --- | --- |
| [Dec 10](https://github.com/ricardoho1607/shrimply/actions/runs/48549429801) | TypeScript caught duplicate resource fields. | Source corrected in `3c1f0e4a`. |
| [Dec 16](https://github.com/ricardoho1607/shrimply/actions/runs/49831104399) | A listener check expected an inline user ID after it moved to a variable. | Test corrected in `4a92e2c8`. |
| [Dec 23](https://github.com/ricardoho1607/shrimply/actions/runs/51394599188) | A cache test still expected unversioned images to be immutable. | Test corrected in `032384a7`. |

## Good tests

The local review searched 5,827 recorded tool outputs across 88 Shrimply agent sessions for failures and fixes. Some records overlap or have truncated output. The table identifies 64 retained cases in 26 files tied to reproduced defects, slow operations or regression checks. A failed fixture or a missing tool alone did not qualify. All 64 passed in every measured run.

| File | Cases | What the tests protect | Related change |
| --- | ---: | --- | --- |
| `app/hooks/firebaseSyncLifecycle.test.cjs` | 7 | Empty queue replaced farm state and wrote a large cache. Restore also accepted unconfirmed writes. | `965a901e`, `dd2fad6f` |
| `app/services/offlineWorkspace.test.cjs` | 5 | A save could report success without secure storage. The overlay also read 48,825 IDs for 50 edits on 1,000 rows. | `43e8e3a1`, `dd2fad6f` |
| `app/shrimpReportsStats.test.cjs` | 3 | Repeated harvest scans and date parsing on mobile reports. | `61dec2ee`, `aa82f71d` |
| `app/store/cycleTechnicianAssignment.test.cjs` | 7 | New cycles lost assigned technicians or failed to trim their IDs. | `91b63514` |
| `app/store/recentTransactions.test.cjs` | 2 | Recent transactions broke on partial data and invalid dates. | `61dec2ee` |
| `functions/shared/orsonAppData.test.js` | 2 | An unrelated feed record could replace the water reading source. | `dd2fad6f` |
| `functions/shared/orsonCommandPlan.test.js` | 2 | Treatment corrections could use a negative or missing cost. | `dd2fad6f` |
| `functions/shared/orsonDailySupervisorOptimization.test.js` | 3 | Supervisor work repeated disease queries and missed atomic creates. | `13cc180d` |
| `functions/shared/orsonDecisionTools.test.js` | 6 | An expense of 700 appeared as zero, and the population estimate missed a harvest. A separate period test caught 565,924 date reads. | `dd2fad6f`, `19074c2e` |
| `functions/shared/orsonDocumentExtraction.observation.test.cjs` | 1 | Water depth aliases failed command validation. | `dd2fad6f` |
| `scripts/register-typescript.test.cjs` | 1 | The old preload loaded the full compiler for plain JavaScript. | `c39822d5` |
| `scripts/workflow/checks.test.cjs` | 1 | The previous targeted runner did not cap workers. | `9eb11fdd` |
| `shared/enterpriseCycleRestart.test.cjs` | 2 | Each client read open cycles 1,176 times against a limit of 48. | `a62539be` |
| `shared/enterpriseCycleStatus.test.cjs` | 2 | Closed and hidden ponds incurred unnecessary risk analysis on both clients. | `6dae5b3e` |
| `shared/financeExpenseAllocation.performance.test.cjs` | 1 | Repeated allocation scans exceeded the work bound on the old implementation. | `6810bee3` |
| `shared/financeExpenseAllocation.test.ts` | 1 | Invoice validation repeated for every selected pond. | `74718552` |
| `shared/pondCalculations.performance.test.cjs` | 1 | Negative starting feed could survive without baseline samples. | `c4ff9d70` |
| `shared/pondCalculationsMismatch.test.cjs` | 2 | Two daily records triggered 120 calculations. | `052d8704` |
| `shared/pondNameSort.test.cjs` | 1 | Changing the active locale to Swedish produced the wrong order. | `87b89a63` |
| `shared/reportSnapshots.performance.test.cjs` | 2 | 30 ponds and 120 harvests triggered 7,200 reads. | `a6d56761` |
| `web/src/app/dashboard/feed/latestFeed.test.cjs` | 2 | Filtering the dashboard re-read unchanged feed histories. | `4fe1eacb` |
| `web/src/app/dashboard/finance/financeRenderPerformance.test.cjs` | 4 | A closed modal calculated allocations and unchanged finance views repeated expensive work. | `6810bee3` |
| `web/src/app/dashboard/ponds/pondSearch.test.cjs` | 1 | Search repeated six full calculations for two visible ponds. | `9a264b1b` |
| `web/src/hooks/notificationFallback.test.cjs` | 3 | Duplicate lookups grew with each alert instead of each unread type. | `82a72fd5` |
| `web/src/lib/cogsReport.test.cjs` | 1 | Matching harvest and sale references took 241,401 reads against a 402-read limit. | `c30a678e` |
| `web/src/lib/reportIntegrity.test.cjs` | 1 | A printed cash flow deficit looked the same as a positive balance. | `dd2fad6f` |

## Reproduction

Run `npm test` ten times sequentially with Node 24.19.0 on the same machine with the same dependencies and worker count. Compare `9eb11fdd` (baseline), `f20abaac` (first pass) and `7c5d2903` (final test code). Time includes npm startup. The reported test names and counts were checked across every run, including duplicate names. There were no skips, cancellations or retries. Separate emulator, browser and experiment commands are outside this suite.

| Run | Baseline (s) | First pass (s) | Final (s) |
| ---: | ---: | ---: | ---: |
| 1 | 33.243 | 27.565 | 24.843 |
| 2 | 33.597 | 29.773 | 24.796 |
| 3 | 38.789 | 30.822 | 26.772 |
| 4 | 42.676 | 31.854 | 28.247 |
| 5 | 44.101 | 32.076 | 28.961 |
| 6 | 40.744 | 32.359 | 30.099 |
| 7 | 41.340 | 32.904 | 30.062 |
| 8 | 49.409 | 32.895 | 30.070 |
| 9 | 43.568 | 32.979 | 30.369 |
| 10 | 40.463 | 33.045 | 30.582 |
