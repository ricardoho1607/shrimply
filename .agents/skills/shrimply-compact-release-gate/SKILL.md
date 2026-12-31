---
name: shrimply-compact-release-gate
description: "Run Shrimply's compact checks before SHIPALL, PUSHALL, PUSHWEB, or an explicit Shrimply pre-push check. Excludes other projects."
---

# Shrimply Compact Release Gate

Catch obvious build, security, signing, and release regressions with minimal commands and token usage. Do not perform a deep architecture audit.

## Workflow

Run the checks before continuing SHIPALL, PUSHALL, or PUSHWEB (case-insensitive). A standalone check ends with its report. Apply the repair rule only within an authorized release or fix request.

For `shipall`, `pushall` and `pushweb`, follow the repository's [release workflow definitions](../shrimply-release-shortcuts/SKILL.md). These are named workflows, not required shell executables. After the checks pass, carry out every step of the requested workflow; Git push alone does not complete it. Do not block because there is no shell command with that name. Apply the repair rule below to failed checks; report unresolved blockers or failed remote release steps. Editing or discussing these definitions does not authorize deployment.

If a required check fails:

- Pause release actions and diagnose the cause. Fix a clear defect within the intended release scope; preserve assertions and safety checks.
- Rerun the failed check and checks affected by the fix. Refresh the explicit scope and journal if sources changed, then continue the already authorized shortcut once all required checks pass.
- Do not commit, merge, push, deploy or publish while a required check still fails. Reverify completed remote stages before resuming; do not repeat successful deployments unnecessarily.
- After two focused unsuccessful repair attempts, or when credentials, external services, material product decisions or out-of-scope destructive work block progress, report `COMPACT GATE: BLOCKED` with the failed check, relevant file, reason and required next action.

If all checks pass:

- Report `COMPACT GATE: PASS`.
- List only the checks actually run.
- Continue only the requested shortcut, if any.

Do not deploy anything unless a separately requested release requires it.

### Workflow companion

Use `docs/coding-release-workflow.md` and the repository workflow companion to record the
fresh gate against an explicit release scope and resume an authorized release. A cached
individual check or recorded remote stage never replaces this gate or independent production
verification. Preserve required checks; choose narrow non-overlapping changed-code checks.
The companion performs no Git push, deployment or OTA action. If a journal cannot represent
a complex Firebase change, continue explicit target planning under the existing release rules.

## Checks

Run only these checks unless the current diff clearly requires one additional targeted check.

### 1. Git

Run:

```bash
git status --short
```

Confirm:

- No accidental credential files are present.
- No unexpected generated or build files are present.
- Current changes match the intended work.

Do not perform a large repository scan.

### 2. Secrets and signing

Use Git metadata to ensure it is not tracking obvious sensitive files:

- `*.jks`
- `*.keystore`
- `*.p12`
- `*.key`
- Private `.env*` files
- Service-account or private-credential JSON files

Never print secret contents.

If available, run:

```bash
node scripts/check-android-release-integrity.js
```

Treat failure as blocking.

### 3. Android identity

Confirm the production identity has not changed:

- Package: `com.shrimply.tech.investashrimp`
- EAS project ID: `8a20b603-ee9c-44cc-8797-1865788511db`

Treat an unexpected change as blocking. Do not inspect signing certificates unless relevant files changed.

### 4. Changed-code validation

Inspect the current diff and run only checks relevant to changed areas.

#### Functions

If `functions/**` changed:

```bash
node --check functions/index.js
```

Run directly relevant existing Node tests. Run Orson tests if Orson changed. Run invite-related tests if invite or team security changed. Do not run every backend test when unrelated.

#### Firestore rules

If `firestore.rules` changed, validate the rules using the local or demo emulator. Never use production Firestore.

#### Mobile

If mobile TypeScript or JavaScript changed, run targeted lint or type checking for changed files where supported.

#### Web

If web code changed, run targeted lint or type checking for changed files where supported.

## Risk check

Quickly inspect the diff for changes involving:

- Authentication
- Firestore security
- Orson quotas or security
- Team roles or invites
- Payments or subscriptions
- Android signing or package identity
- Expo native configuration

If one changed, run its relevant targeted test. Otherwise, perform no additional analysis.

## Exclusions

Do not automatically run:

- A full repository audit
- A full dependency audit
- `npm audit`
- A complete historical secret scan
- Every repository test
- Firebase deployment
- An EAS build
- Play submission
- OTA publication
- Web deployment
- Architecture review

A gate alone never authorizes publication or deployment.

## Output

On success, use:

```text
COMPACT GATE: PASS
- Git status: PASS
- Android integrity: PASS
- Functions syntax: PASS
- Orson tests: PASS
```

Include only checks actually run. Stop after a standalone check. Continue only the explicitly requested release.

On failure, use:

```text
COMPACT GATE: BLOCKED
- Failed check: <check>
- File: <file>
- Reason: <short reason>
- Fix: <smallest recommended fix>
```

## Full Release Gate

Do not treat the Compact Gate as certification of a finalized Shrimply version. For final certification, use the separate full Shrimply Release Gate only when the user explicitly requests it.
