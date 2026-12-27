# Guardrails

- Natural internal links only, where they fit the sentence. Never forced.
- Indexing always reported as requested, indexed, and not yet indexed, three separate counts per engine. Requesting is not proof of indexing.
- No invented claims, prices, reviewers, testimonials, or farm cases. Free up to 10 ponds is the only pricing claim unless verified pricing is given in the task.
- No em dash character anywhere in copy, captions, or handovers. Use commas, full stops, or reword.
- Pushweb only when Ricardo or Orson says so. Never deploy, commit to v4.5, or request indexing on an audit or research ask.
- The daily SEO queue keeps running unless Ricardo says pause. Recommendations do not override the queue.
- Permissions by task: read-only for audits and research, full access only when building or pushing.
- Reasoning by task: High for audits and data decisions, Medium for routine builds.
- Every build in its own worktree off v4.5, merged only through the pushweb gate.
- Final report always names what changed, the commit, live URLs, exact file names and Finder paths for anything saved, and the thread title.

# Local tooling

For fresh worktrees, path discovery or release scope problems, use the [Shrimply worktree skill](.claude/skills/shrimply-worktree/SKILL.md).
Run `npm run workflow -- doctor` to check the current checkout.
Before submitting progress headings or using hybrid worker tools, check `npm run workflow -- agent-inputs` for their accepted inputs.
This does not authorize delegation. See [fleet evals](evals/fleet/README.md) to test tooling changes.

# Release commands

`pushall`, `shipall`, and `pushweb` are saved release workflow shortcuts, not required shell executables. Interpret the user's shortcut case-insensitively and follow its steps below. Do not stop after Git push or require a shell function with the same name.

Run the compact release gate before starting the requested release workflow. A request to explain, check, or edit these definitions does not authorize deployment.

### Fix failed checks and continue

For all three release shortcuts, pause release actions when a required check fails. Diagnose
and fix a clear defect within the intended release scope, preserving assertions and safety
checks. Rerun the failed check and checks affected by the fix. Refresh the explicit scope and
journal when sources change, then continue the already authorized release once all required
checks pass. Do not ask for the same release authorization again. Reverify completed remote
stages before resuming; do not repeat successful deployments unnecessarily.

Stop and report a blocker if two focused repair attempts fail, credentials or an external
service prevent progress, or the repair needs a material product decision, unrelated changes,
or a destructive action outside the release authorization. Never bypass a failing check.

## 12. SHIPALL / PUSHALL Release Shortcut

When the user says `SHIPALL` or `PUSHALL` (case-insensitive), treat it as explicit authorization to execute this production release workflow:

Cloudflare release procedure: production is Worker `shrimply-web` in account `d54c227204771100a474a5b0117d7e93`, serving `https://www.shrimplytech.com`. Pushes to `v4.5` trigger `.github/workflows/cloudflare.yml`. Both shortcuts use a non-blocking web handoff: confirm GitHub accepted the exact release run, report its URL/status, and leave it running. Do not wait for the web build, watch it to completion, or claim the new version is live before it succeeds. GitHub continues its build, deployment and live verification checks. Local required checks still run fresh; a known failed/canceled run blocks a successful handoff. Vercel is retained only for rollback; never deploy there during normal releases. Never commit credentials or private environment files.

For both shortcuts, hand off the web stage as follows:

- Find the exact release run with `gh run list --repo ricardoho1607/shrimply --workflow cloudflare.yml --branch v4.5 --commit FULL_SHA --json databaseId,headSha,status,conclusion,url`.
- If no run exists because only ignored paths such as `docs/**` changed, first verify the remote `v4.5` head still equals `FULL_SHA`, then dispatch `gh workflow run cloudflare.yml --repo ricardoho1607/shrimply --ref v4.5`. Confirm that exact-commit run was accepted. Do not dispatch again when a matching run already exists.
- Accept `queued`, `in_progress`, or a completed successful run. A failed, canceled, timed-out or approval-blocked run is a blocker. Record the exact SHA, branch, run ID, URL and observed status under the journal's `cloudflare-start` stage.
- Return after the accepted web run and all other required shortcut steps. Do not run `gh run watch` or wait for `npm run cloudflare:verify` by default. Report “queued/running; live deployment not yet verified” and the run URL. Do not create a background monitoring task or promise a later update.
- Keep the journal pending (`handoffReady:true`, `recordedComplete:false`), without inventing active-version or live-verification evidence. The `cloudflare` and `verify` stages remain available if the user later asks to check completion. If the run already succeeded, report only the facts actually verified.

1. **Prepare the commit:** Run the fresh compact gate, commit only intended changes, and verify the exact source scope.
2. **Deploy Changed Firebase Targets before pushing:** If the release changes Firebase runtime/configuration, deploy only affected targets and verify them before pushing, so the automatically published web client never arrives ahead of its backend. This includes Functions, Firestore rules/indexes, Storage rules, Hosting and relevant configuration. Skip Firebase when unaffected.
3. **Push and hand off Cloudflare:** Push `v4.5` to GitHub, verify the remote SHA and accepted exact-commit GitHub run, then leave the web build running. A Git push alone is not enough; confirm a run exists. For another branch, stop before pushing for production; do not merge or change production branches without authorization.
4. **Push Android OTA Update:** Publish an Expo/EAS OTA update to the production channel for Android only and verify it points to the new release. Do not publish iOS during `SHIPALL`/`PUSHALL` unless explicitly requested.
5. Report the Git commit/branch, GitHub run URL and observed web status, affected Firebase targets deployed or skipped, and verified Expo update URL. Label the web deployment pending when it has not been verified live.

Safety rules:
- Pause release actions if a required check fails; follow the repair-and-continue rule above.
- Preserve unrelated user changes and do not include them in the release commit.
- `SHIPALL`/`PUSHALL` authorizes deployment of Firebase targets changed by the release. It does not authorize unrelated Firebase data mutations, branch merges, native EAS/store builds, or app-store submission unless the user explicitly requests them.

## 13. PUSHWEB Release Shortcut

When the user says `PUSHWEB` (case-insensitive), run the fresh compact gate, commit and push only intended web changes to `v4.5`, then follow the non-blocking Cloudflare handoff above. Confirm the exact-commit run is queued/running or already successful, share its URL and return. Do not wait for the web deployment to finish.

Report the Git commit hash, branch, GitHub run URL and observed status. Do not call the new version live or verified while the run is pending. `PUSHWEB` does not authorize Expo/EAS updates, Firebase deployment, Firestore rule changes, branch merges, native builds, or app-store submission.

## Workflow efficiency

Use the repository companion described in `docs/coding-release-workflow.md` for local preflight,
scoped check summaries and exact-commit release bookkeeping. `npm run workflow -- doctor`
checks local tools. The helper never commits, pushes, deploys or publishes; execute every
authorized local/Firebase/Android step above and verify the accepted web run before recording
handoff evidence. Record completed web deployment evidence only after it has been verified.

Before a release gate, start a journal with the correct base and explicit intended file list.
On failure, inspect `npm run workflow -- release status`, reverify completed remote pointers,
and resume the first unfinished stage. Do not repeat successful deployment stages unnecessarily.
If the helper cannot represent a complex Firebase configuration, use the existing manual
workflow with explicit target planning; never omit required targets or treat bookkeeping as
production verification. Mandatory gates always run fresh. Only explicitly eligible checks
may reuse success with unchanged inputs; keep all required final checks and reviews.

Keep coding handoffs to the goal, relevant paths, acceptance criteria, exact checks and unresolved
issues. Avoid repeated full transcripts and overlapping test commands. Use `.nvmrc` and the
current Node executable for child checks. `npm test` stays serial by default because a measured
parallel run was slower; `--parallel` is opt-in with a shared worker budget. This section does
not authorize a release or change a user's selected coding workflow.
