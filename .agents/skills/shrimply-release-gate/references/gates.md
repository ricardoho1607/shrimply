# Release Gate Checklist

## Contents

1. Repository identity
2. Exact candidate and worktree
3. Repository security
4. Android release integrity
5. Dependency reproducibility
6. Firebase Functions
7. Orson security
8. Team and invite security
9. Firestore rules
10. Mobile validation
11. Web validation
12. Release classifications
13. Version sanity
14. Changed-file risk review
15. No accidental deployment
16. Required report

## 1. Repository identity

Treat these values as authoritative:

- Android package: `com.shrimply.tech.investashrimp`
- EAS project: `@shrimply.tech/investashrimp`
- EAS project ID: `8a20b603-ee9c-44cc-8797-1865788511db`
- Production Android builds: EAS Build, remote credentials, Google Play App Signing, and EAS remote versionCode management/auto-increment

Never accept `com.shrimplytech.shrimply`. Fail if production configuration changes to it or any unexpected package.

## 2. Exact candidate and worktree

Record the current branch, full and short commit SHA, repository status, staged files, unstaged files, and untracked files. Use checks equivalent to:

```sh
git branch --show-current
git rev-parse HEAD
git status --short
```

Fail if tracked source or configuration changes are staged or unstaged. Permit untracked developer-only files only when clearly unrelated to the build and non-sensitive. Never silently ignore an untracked credential.

## 3. Repository security

Inspect currently tracked files without printing secret contents. Fail when Git tracks private or sensitive material, including:

- `*.jks`, `*.keystore`, `*.p12`, or `*.pfx`
- private `*.pem` or `*.key`
- service-account or Google private-key JSON
- production `.env`, `.env.local`, or credential exports
- Firebase Admin credentials or signing-password files

Public Firebase client configuration is not automatically secret. A historical Shrimply upload JKS in old Git history does not itself fail the gate, but the current tree must not track it.

Run `node scripts/check-android-release-integrity.js` when present. Fail if it fails.

## 4. Android release integrity

Verify:

- the Android package and EAS project ID match the authoritative values
- the production EAS profile uses remote credentials and correct store distribution
- versionCode remains remote/auto-increment where intended
- release Gradle configuration does not silently use debug signing
- release configuration does not reintroduce tracked signing credentials

Do not rotate or download keys. Fail unexpected package or EAS linkage changes.

## 5. Dependency reproducibility

Inspect package manifests, lockfiles, and package managers before installing. Use deterministic installation for every required workspace, including root and web where applicable. Prefer `npm ci` when a valid package-lock exists. Do not upgrade dependencies.

Fail inconsistent lockfiles/manifests or required install failures.

## 6. Firebase Functions

Validate without deployment:

- Run `node --check functions/index.js`.
- Syntax-check important supporting JavaScript where appropriate.
- Discover and run all appropriate existing pure Node tests rather than relying on a stale hardcoded list.
- Prefer `node --test functions/*.test.js` when compatible.
- Use documented environments for tests that require them, without production access.

Relevant suites may include Orson request policy, backward compatibility, learning, admin intelligence, and invite security. Fail any required backend test failure.

## 7. Orson security

Verify through implementation inspection and relevant tests:

- usage accounting is server-authoritative
- chat, projection, and combined limits remain enforced when part of the architecture
- changing `aiFunction` to `chat` cannot trivially bypass projection classification
- the hardened backend constructs authoritative system instructions server-side
- required rollout and backward-compatibility fields remain supported
- clients cannot write authoritative `orsonUsage`

Fail any regression.

## 8. Team and invite security

Run existing invite and company-membership security tests. Where implemented, verify:

- token validation
- prevention of client-selected role escalation
- prevention of recipient-selected company-boundary changes
- rejection of expired and revoked invitations
- prevention of single-use invitation replay
- consistent membership updates
- prevention of unauthorized self-addition to companies

Do not redesign the architecture. Mark the required-gates row `NOT APPLICABLE` only when the capability truly is absent. Fail regressions.

## 9. Firestore rules

Use Firebase Emulator Suite or an equivalent local/demo rules check, never production. Use a non-production project such as `demo-shrimply`.

Compile the rules. A known pattern is:

```sh
npx firebase-tools emulators:exec --only firestore --project demo-shrimply "echo firestore-rules-ok"
```

Use the Java version required by installed Firebase tooling; Java 21 has previously worked. Run rules tests when present. Require:

- rule compilation
- passing security-rule tests
- server-write-only `orsonUsage`
- invite and company-boundary protections where implemented

Fail compilation or required test failures.

## 10. Mobile validation

Inspect package scripts, then run the repository's current mobile lint and TypeScript checks. Use the strongest validation that does not require production credentials. At minimum, validate security-critical and recently changed files.

Pass when full-project lint and typecheck succeed. Treat a historical failure as `PRE-EXISTING` only with proof that the same failure existed in the previously accepted baseline and the candidate does not worsen it. Otherwise fail. Never suppress a new error.

## 11. Web validation

In the web workspace, run as applicable:

- deterministic dependency installation
- ESLint
- TypeScript with `--noEmit`
- production build when feasible without production secrets

Inspect scripts before selecting exact commands. Do not deploy to Cloudflare or Vercel. Fail new TypeScript, build, lint, or security errors.

## 12. Release classifications

### OTA

Compare against the previous release baseline.

- `OTA_SAFE`: changes are limited to JavaScript, TypeScript, assets, or configuration compatible with the installed native runtime.
- `NATIVE_BUILD_REQUIRED`: changes affect native Android/iOS code, native dependencies, Expo SDK/runtime compatibility, native permissions, config plugins requiring regeneration, native build configuration, or runtimeVersion compatibility.

Choose `NATIVE_BUILD_REQUIRED` when uncertain. Do not publish an OTA.

### Firebase backend

- Report `DEPLOY_REQUIRED` for Firebase Functions when `functions/**` changed; otherwise `NOT_REQUIRED`.
- Report `DEPLOY_REQUIRED` for Firestore rules when `firestore.rules` changed; otherwise `NOT_REQUIRED`.
- Prefer backend-first ordering when clients depend on new backend behavior unless compatibility analysis proves another order safe.

Do not deploy.

### Store build

Report `REQUIRED` when the native/runtime analysis requires a new store build; otherwise `NOT_REQUIRED`.

## 13. Version sanity

Verify the app version, Android versionCode strategy, package identity, EAS linkage, Expo runtime/version configuration, and relevant release channel/profile.

Do not force a local Android versionCode when EAS remote versioning is authoritative. Report the known production versionCode when locally or safely available, but do not require live production access.

## 14. Changed-file risk review

Review the diff from the previous accepted baseline. Identify and add targeted checks for changes involving:

- authentication
- Firestore rules or Firebase Functions
- company membership or team roles
- Orson
- payments or subscriptions
- Android release/signing or Expo native config
- secrets
- user-data deletion or migration

Do not limit validation to the static checklist when the diff introduces another risk.

## 15. No accidental deployment

Inspect changed scripts, workflows, and configuration. Confirm the gate did not deploy Firebase, deploy Cloudflare or Vercel, run an EAS production build, publish OTA, submit to Google Play, alter production, merge, push, create a GitHub release, rotate credentials, replace signing keys, change Firebase projects, or change Play settings.

Report `Production actions performed: NONE` unless the user gave separate explicit instructions outside this skill.

## 16. Required report

Keep the report concise and use this structure:

```markdown
# Shrimply Release Gate

Version branch:
Commit:
Result: PASS / FAIL / UNVERIFIED

## Required gates

- Git/worktree: PASS/FAIL
- Repository secrets: PASS/FAIL
- Android release integrity: PASS/FAIL
- Dependencies: PASS/FAIL
- Firebase Functions: PASS/FAIL
- Orson security: PASS/FAIL
- Invite security: PASS/FAIL/NOT APPLICABLE
- Firestore rules: PASS/FAIL
- Mobile validation: PASS/FAIL
- Web validation: PASS/FAIL

## Release classification

OTA: `OTA_SAFE` / `NATIVE_BUILD_REQUIRED`
Firebase Functions: `DEPLOY_REQUIRED` / `NOT_REQUIRED`
Firestore rules: `DEPLOY_REQUIRED` / `NOT_REQUIRED`
Store build: `REQUIRED` / `NOT_REQUIRED`

## Findings

For each actionable failure: file, command/check, reason, and required remediation.

## Production actions

`NONE`

## Certification

For PASS:
`Certified commit: <full SHA>`
`This exact commit passed the Shrimply Release Gate.`

For FAIL or UNVERIFIED:
`DO NOT create the next finalized version from this commit yet.`
```

Use warnings only for non-blocking observations. Never use `PASS WITH WARNINGS` for an unresolved required security check.
