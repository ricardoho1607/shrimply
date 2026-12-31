---
name: shrimply-release-gate
description: "Certify a Shrimply candidate on explicit request for the full Release Gate. Excludes routine SHIPALL, PUSHALL and PUSHWEB."
---

# Shrimply Release Gate

Act as Shrimply's independent manual CI system. Try to prove the release candidate unsafe; certify it only when every required gate succeeds.

## Load the checklist

Read [references/gates.md](references/gates.md) completely before running any checks. Treat every required gate and classification there as mandatory.

## Enforce the trigger boundary

Run the full gate only after an explicit request such as:

- `Run the Shrimply Release Gate`
- `Run release gate on v2`
- `Check if v3 is ready for release`
- `Certify this version`
- `Run release gate and create v4 if it passes`

Do not infer a request for the full gate from routine development or release-adjacent work.

## Preserve safety

- Perform read-only and local validation without repeatedly requesting permission.
- Continue through all available checks after a failure to produce one complete report.
- Do not deploy, publish, submit, merge, push, modify production, rotate credentials, download keys, or make unrelated fixes.
- Do not weaken checks, remove tests, hide errors, or change security rules to manufacture a pass.
- Do not print secret contents.
- Never test Firestore rules against production.
- Implement remediation only when the user explicitly asks for fixes. After fixes, rerun the complete gate from the beginning.

## Pin the candidate

Record the branch, full and short commit SHA, worktree status, staged files, unstaged files, and untracked files before testing. Identify the exact commit in the final report.

Fail when tracked source or configuration changes are staged or unstaged because the tested filesystem is not reproducible from the commit. Permit an untracked developer-only file only when it is demonstrably unrelated to the build and non-sensitive. Never ignore an untracked credential.

## Apply result semantics

Return exactly one overall result:

- `PASS`: every required check succeeded and the candidate is reproducible.
- `FAIL`: at least one required check failed.
- `UNVERIFIED`: a required check could not be run or established.

Never convert an unexecuted required check into `PASS`. Do not use `PASS WITH WARNINGS` for unresolved required or security checks.

## Create a next-version branch only when requested

Running the gate alone does not create a branch. When the user explicitly requests the gate and next-version creation:

1. Run the complete gate.
2. Require `PASS`.
3. Confirm the worktree still points to the certified commit.
4. Use the explicitly requested next branch name. For integer versions only, increment `vN` to `vN+1` if unspecified. For a dotted version such as `v4.6`, confirm the intended next version if unspecified.
5. Create the branch from that exact commit without intervening code changes.
6. Report the new branch and certified parent SHA.

Do not deploy or release because a branch was created. Do not create the next finalized version after `FAIL` or `UNVERIFIED` unless the user explicitly overrides the result after seeing it.

## Report concisely

Use the exact report structure in [references/gates.md](references/gates.md). Include only actionable findings, the classifications, production actions, and certification statement.
