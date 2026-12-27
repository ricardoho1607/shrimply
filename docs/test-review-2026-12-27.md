# Test review, 27 December 2026

## Test cleanup

| Measure | Before | After |
| --- | ---: | ---: |
| Tests reported by `npm test` | 2,022 | 2,009 |
| Full suite median, 10 runs | 41.04 s | 32.22 s |
| Total time for 10 runs | 407.93 s | 316.27 s |
| Failed runs | 0/10 | 0/10 |
| GitHub build job median, 2 runs each | 126.5 s | 61 s |

The local median fell 21.5%. Node workers share compiled JavaScript for one run. They still run each file in its own process. Cloudflare and other release checks now run in separate files so one worker no longer handles all the slow Git fixtures. The default remains up to four workers with the app and web groups run in sequence.

Four lightweight agents reviewed 317 test files and one browser check by area. Of 2,022 baseline cases, 2,003 stay, six lose redundant assertions and 13 go. Five of the 13 were duplicate registrations. The other eight checked retired UI or imports, repeated real date-picker scenarios, tested Expo's parser directly or duplicated page export validation. Runtime compatibility, offline writes, authorization and data checks stay.

## What was removed

| Area | Decision |
| --- | --- |
| Orson, finance and harvest | Drop the extra test wrapper and register five repeated cases once. The focused Orson command retains its four cases. The full suite also covers prediction snapshots. |
| Mobile SOPs and Sites MCP | Remove one source scan and three checks for a retired page. Keep redirects, offline replay, native runtime alignment and backend access controls. |
| Mobile and web daily reports | Drop two date implementation checks. The screen tests still exercise day changes, timezone changes and explicit dates. |
| Dependencies and page exports | Remove one Expo-only case and one check for a helper export that the web build rejects. Keep the native project compatibility check. |
| Six trimmed cases | Remove package and screen absence assertions, redundant handler type checks, UUID self-validation and a repeated finance ID comparison. |

## GitHub timing

The existing release workflow runs a subset of tests. Its main cost was installing three independent lockfiles in sequence. Both workflows now use concurrent `npm ci --prefer-offline` installs, still run npm audits and fail if any install fails.

- [Controlled comparison](https://github.com/ricardoho1607/shrimply/actions/runs/52043278942) on the same source gave job times of 111 and 142 seconds before, then 90 and 80 seconds with the new installer. Median install time fell from 88.5 to 36.5 seconds.
- [Final test and installer changes](https://github.com/ricardoho1607/shrimply/actions/runs/52043587538) took 57 and 65 seconds, including installs of 23 and 19 seconds. These were separate runs. Runner and cache differences can affect timings.

All six jobs used Ubuntu 24.04, the repository Node version, the existing cache setup, placeholder public settings and the real `npm run cloudflare:build`. Wall time runs from job start through cleanup. The temporary workflow had read-only repository access and no deploy step. It was removed after measurement. Production wall time after merge remains unknown.

## Failure history

For the 30 days ending 2026-12-27 at 02:09 UTC, 33 PRs (#6 through #38) covered 55 distinct commits. GitHub returned no PR check runs, commit statuses or PR-triggered Actions runs. There is no PR failure rate or PR wall time to report.

All 79 Actions runs were release pushes. The 76 successful runs took a median 169.5 seconds from creation to completion, including queue, deployment and verification. Two stale test failures out of 79 runs (2.5%) were deterministic. No random failure was confirmed.

| Failed release | Finding | Resolution |
| --- | --- | --- |
| [Dec 10](https://github.com/ricardoho1607/shrimply/actions/runs/48549429801) | TypeScript caught duplicate resource fields. | Source corrected in `3c1f0e4a`. |
| [Dec 16](https://github.com/ricardoho1607/shrimply/actions/runs/49831104399) | A listener check expected an inline user ID after it moved to a variable. | Test corrected in `4a92e2c8`. |
| [Dec 23](https://github.com/ricardoho1607/shrimply/actions/runs/51394599188) | A cache test still expected unversioned images to be immutable. | Test corrected in `032384a7`. |

## Good tests

The local review used available Shrimply agent activity, recorded failures and fixes. Some records overlap or have truncated output. The table identifies 64 retained cases in 26 files tied to reproduced defects, slow operations or regression checks. A failed fixture or a missing tool alone did not qualify. All 64 passed in every measured run.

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

Run `npm test` ten times sequentially on Node 24.19.0. Compare the same machine, dependencies and worker count. The baseline was `9eb11fdd`. The test code was frozen at `f20abaac`. Time includes npm startup. No cases were skipped or retried within a run. Separate emulator, browser and experiment commands are outside this suite.

| Run | Before (s) | After (s) |
| ---: | ---: | ---: |
| 1 | 33.243 | 27.565 |
| 2 | 33.597 | 29.773 |
| 3 | 38.789 | 30.822 |
| 4 | 42.676 | 31.854 |
| 5 | 44.101 | 32.076 |
| 6 | 40.744 | 32.359 |
| 7 | 41.340 | 32.904 |
| 8 | 49.409 | 32.895 |
| 9 | 43.568 | 32.979 |
| 10 | 40.463 | 33.045 |
