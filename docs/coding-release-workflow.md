# Coding and release workflow

The companion command runs local checks and keeps a release checklist. It never commits,
pushes, deploys, publishes OTA updates, changes credentials, or edits global agent settings.
An explicit user release request still authorizes the existing release workflow. Discussing
or editing the workflow does not authorize a release.

## Verify the current source

Run `npm run workflow -- freshness` before relying on this checkout. It fetches
only the production branch and reports the exact local and upstream commits,
ahead and behind counts, and whether there are local edits. A nonzero exit
means the checkout lacks upstream commits or the check failed. Read the
[worktree guide](../.agents/skills/shrimply-worktree/SKILL.md) before continuing.
Local commits and edits can differ from the release even when the exit code is zero.

## Start with the same tools

Use the repository's `.nvmrc` (Node 24.19.0) and its matching npm. The helper supports Node 22
or newer. `npm run workflow -- doctor` checks local tools
without contacting production. Child processes use the current Node executable and put its
directory first on their PATH. It never installs anything or changes your shell.

For this Mac, if `node` or `npm` is missing from the shell PATH, bootstrap with:

```sh
/Users/ricardoho/.nvm/versions/node/v24.19.0/bin/node scripts/workflow/cli.cjs doctor
```

The other examples use the normal npm command:

```sh
npm run workflow -- check workflow-tests
npm run workflow -- check workflow-tests --fresh
npm run workflow -- check --tests scripts/dependency-compatibility.test.cjs
npm run workflow -- check android-integrity
npm run workflow -- check functions-syntax
```

Only the standard-library workflow tests may reuse success. Reuse requires identical source,
test inventory, command, runtime binary, environment, lockfiles and runner inputs. Failed,
interrupted or changed-during-execution checks cannot be reused. Emulator, full-app,
environment-sensitive and mandatory release checks always run fresh. The full compact gate
still includes Git, secret/signing metadata, Android identity, integrity, changed-code checks
and relevant risk checks; a single helper check does not replace it.

State is private and ignored under `.workflow-state/`. Output is bounded in memory; raw logs
and environment values are not saved. Corrupt/symlinked state is rejected. A stale write lock
is not automatically removed: confirm its recorded PID has stopped before deleting the lock.

## Repeat a mobile type check during local edits

Run `npm run typecheck:local` from the root while editing mobile or shared code.
It checks the root TypeScript project and stores compiler data in the ignored
`.expo/agent-check.tsbuildinfo` inside this checkout. The first run builds the cache.
Later runs check changes and affected imports. Use one writer per checkout.
The web project has its own type check and cache.

Keep final and release checks fresh. Use `npx tsc --noEmit --incremental false`
for a clean root check. The local command does not change the defaults or release steps.

## Keep coding packets small

Give the implementer a goal, relevant paths, acceptance criteria and exact checks. Keep
step checks narrow; do not list a file both in a broad test command and a second overlapping
command. Retain required checkpoints, reviews and final checks. Reuse a passing result only
when its relevant inputs are unchanged and existing policy permits it. On failed starts,
diagnose tool/access failures first; do not weaken permissions. Resume saved work only after
confirming the old worker stopped. Do not restart completed steps without a reason.

`npm run workflow -- handoff` prints local tool information and the next recorded release
stage. Include only the goal, changed files, check results and unresolved issues in agent
handoffs; omit full transcripts and routine passing logs.

### Sharing a machine across audit agents

When running a two-agent audit, split the file list once and assign each path to one
owner. Keep a short checkpoint for each batch with the commit, reviewed paths, findings,
checks and the next unreviewed path. Count a file as manually reviewed only once someone
has read it. If usage runs out, keep the checkpoint and partial edits. Wait for capacity
before retrying. Confirm the old worker stopped and compare the current diff with the
checkpoint before continuing. Recheck any changed inputs.

Run one heavy job at a time on the same machine. The other agent can read code or review
results while the first runs a build, full suite or timed benchmark. Use one scoped check
for related files. For example, from the root run

```sh
npm run workflow -- check --tests functions/webRevision.test.cjs web/src/hooks/webEfficientViews.test.cjs
```

This returns a short success summary or the tail of a failing run. Targeted checks run
fresh with up to three test workers, leaving a core free where possible. This is a limit
per command. Separate checkouts do not share it. Large batches may take longer. Keep
all mandatory release checks and review steps.

## Test scheduling and measurements

`npm test` keeps serial test groups by default: a local same-revision comparison measured
22.2 seconds serial versus 28.5 seconds parallel. `--parallel` is an explicit experiment,
not the default. A total budget of at most four Node test workers (also bounded by available
CPU count) is shared across active groups. Discovery,
TypeScript preload, each group's working directory and failures are preserved. An ordinary
failure does not skip the other group. Interruptions terminate the groups and their descendants
on macOS/Linux. Tests that launch their own subprocesses can exceed the test-worker budget.

```sh
npm test -- --serial
npm test -- --parallel --workers=4
```

Group and total durations are printed. Compare the same revision, Node version, worker
budget and test inventory. Parallel execution is not a promise of faster execution on a
CPU-bound machine. No AI-token or financial savings are inferred from test durations.

## Start and resume a release checklist

Before the compact gate, freeze the intended file scope and the base commit representing
the start of this release. Files must exactly match committed changes since that base plus
pending source changes. Do not guess the base as `HEAD~1` if the release spans several commits.
Existing unrelated source changes must be isolated first. Untracked generated `output/`,
`tmp/` and `artifacts/` files are not included. Credentials and generated files cannot be selected.

```sh
npm run workflow -- release start pushweb --base BASE_SHA --files web/src/example.tsx
npm run workflow -- release status
```

`shipall` is an alias for `pushall`. A new record requires `--replace` when one already exists;
the previous record is archived locally. Do not replace a record merely to retry a failed stage.
Source, configuration, commit or branch mismatches stop resumption. All source inputs are
fingerprinted, so an unrelated source change also requires a new record. Deletions are supported.

The authorized coordinator performs each existing release operation and verifies it before
recording bounded metadata from a local JSON file:

```sh
npm run workflow -- release record gate --evidence /absolute/path/gate.json
```

Gate metadata is `{"passed":true,"checks":{"git":true,"secrets":true,"androidIdentity":true,
"androidIntegrity":true,"changedCode":true}}`. It attests that the complete compact gate and
applicable risk checks passed for the frozen sources. Gates expire after 15 minutes; a long
or resumed release may need a fresh gate before continuing. Commit metadata is `{"sha":"FULL_SHA"}`;
the helper independently checks HEAD, the changed-file scope and uncommitted source changes.

| Stage | Required evidence |
| --- | --- |
| `push` | `sha`, `branch`, `remoteVerified:true`, verified against remote Git |
| `cloudflare-start` | Exact `commit`, `branch:"v4.6"`, numeric-string `buildId`, exact repository `buildUrl`, `status:"queued"` or `"in_progress"`; completed runs also require `conclusion:"success"` |
| `cloudflare` (later verification) | `worker:"shrimply-web"`, account ID, `status:"SUCCESS"`, exact `commit`, `buildProvider:"github"`, numeric-string `buildId`, exact GitHub `buildUrl`, `versionId`, `deploymentUrl:"https://www.shrimplytech.com"`, `liveCommitVerified:true` |
| `vercel` (historical journals only) | `project:"out"`, `status:"READY"`, `commit`, `deploymentUrl` ending in `.vercel.app` |
| `firebase` | Exact sorted `targets`, `verified:true`; if none, `targets:[]` and `skipped:true` |
| `android` | `platform:"android"`, `channel:"production"`, `commit`, Expo `url`, update `group`, `channelVerified:true` |
| `verify` | `pushedSha`, `domain:"https://www.shrimplytech.com"`, exact `deploymentUrl`, `domainMapped:true`, successful numeric `httpStatus`; Cloudflare also needs matching `versionId` and `liveCommit`; PUSHALL needs current `androidGroup` |

Records are coordinator-supplied evidence, **not independent remote verification**. Never put
tokens, environment values, credentials, raw logs or URLs with secret query parameters in evidence.
After a failure, inspect `release status` and continue the first unfinished stage. Missing
verification evidence is a reason to inspect the existing deployment, not blindly redeploy it.
Reverify live Git, domain and applicable Android channel pointers on every resumed release.
Final verification also expires after 15 minutes. `recordedComplete` only describes the record.
For new Cloudflare journals, `handoffReady:true` means the accepted web run and other required
shortcut actions are recorded. `deploymentPending:true` and `recordedComplete:false` make
clear that web completion has not been verified. A handoff must never be reported as live success.

## Preserve release rules

For PUSHALL, SHIPALL and PUSHWEB, a failed required check pauses release actions. Diagnose
and repair a clear defect within the intended release scope without weakening assertions or
safety checks. Rerun the failed check and checks affected by the fix. If sources change,
refresh the explicit file scope and replace the journal, then run the fresh compact gate.
Continue the already authorized release when green; do not request the same authorization
again. Reverify completed remote stages before resuming and avoid duplicate deployments.
Report a blocker after two focused unsuccessful repair attempts, unavailable credentials or
external services, or a repair needing material product decisions or destructive work outside
the release scope. Never bypass a failing required check.

PUSHWEB: fresh compact gate, intended commit, Git push to `v4.6`, exact remote SHA and accepted exact-commit GitHub run. Return with the run URL/status while web deployment continues. It forbids Firebase deployment, Android/iOS OTA, native builds, merges and store submission. The helper rejects detected Firebase and native app changes for this mode.

PUSHALL/SHIPALL: fresh gate, intended commit, affected Firebase targets **before the Git push**, then push and record the accepted web run, publish and verify the Android-only production OTA, and return without waiting for Cloudflare. Do not skip Firebase or Android because the web run has started. No iOS OTA without an explicit request; no native builds, store submission, branch merges or unrelated data mutations.

New Cloudflare journals freeze `webHandoff:true`. Their stages are:

- PUSHWEB: gate → commit → push → cloudflare-start → cloudflare → verify.
- PUSHALL: gate → commit → firebase → push → cloudflare-start → android → cloudflare → verify.

The shortcut may return once `handoffReady` is true, leaving the later `cloudflare` and `verify` stages pending. Historical journals retain their original bindings/order and are not silently reinterpreted. Changing the frozen handoff mode invalidates the journal.

GitHub Actions continues all checks in `.github/workflows/cloudflare.yml`, deploys the website, and runs `npm run cloudflare:verify` to check the live commit and key routes. Local checks reduce failures but cannot guarantee GitHub, network or Cloudflare availability. A failed build stops publication; a failed post-deploy check marks the run failed but does not automatically roll back an already deployed version.

Locate the accepted exact-commit run without watching it to completion:

```sh
gh run list --repo ricardoho1607/shrimply --workflow cloudflare.yml --branch v4.6 --commit FULL_SHA --json databaseId,headSha,status,conclusion,url
```

Replace `FULL_SHA` with the remotely verified release SHA. Record the run ID/URL and observed queued/running status as `cloudflare-start`, then return once the other shortcut steps are complete. Completed runs must have a successful conclusion. Failed, canceled, timed-out or approval-blocked runs are blockers. Do not use `gh run watch`, poll for web completion, create a monitoring automation or promise a later update by default.

Documentation-only pushes may be skipped by path filters. If no matching run exists, verify the remote `v4.6` head still equals the intended SHA, dispatch `gh workflow run cloudflare.yml --repo ricardoho1607/shrimply --ref v4.6`, and confirm that exact run was accepted. Do not dispatch a duplicate or substitute another commit's run.

Report “web deployment queued/running; not yet verified live” with the run URL. If the user later asks for verification, inspect the successful exact-commit run and active Cloudflare version, run `npm run cloudflare:verify` from the matching clean checkout, and only then record `cloudflare`/`verify` evidence. Editing these definitions does not itself authorize a release.

Vercel automatic builds stay disabled and the old project is retained for rollback. Never deploy Vercel as the normal website release or commit `.env.local` or credentials.

Firebase targets are inferred conservatively from the explicit release scope and current
configuration. Changes to `firebase.json`, `.firebaserc`, unknown rules mappings or complex
database layouts require manual target planning through the existing workflow; the helper
blocks rather than guessing. This limitation must not be used to skip required Firebase work.

The helper does not verify cloud credentials or execute remote stages. This keeps existing
deployment verification in the authorized coordinator and avoids a second deployment engine.

## Troubleshoot agent tools

`npm run workflow -- doctor` reports the commit, discovered Expo config, local TypeScript
availability and linked dependency folders under `checkout`. It does not run the project
configuration. Basic command readiness alone does not establish that TypeScript is installed.

`npm run workflow -- agent-inputs` prints the limits for progress labels, worker steps,
risk flags and validation commands. It does not start a worker. Keep the requested check
with the coordinator if the worker cannot run it. See the [fleet eval](../evals/fleet/README.md)
for reproducible examples and a local comparison of instruction changes.

If a release file list differs, the error shows a bounded sample of unexpected and missing
paths. Preserve unrelated work and inspect dependency links before preparing a clean scope.
Never widen the list just to silence the error.
