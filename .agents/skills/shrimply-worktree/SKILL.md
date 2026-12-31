---
name: shrimply-worktree
description: Find Shrimply source, inspect checkout readiness, or diagnose a local release scope mismatch.
---

# Shrimply checkout

## Check the source first

Run `npm run workflow -- freshness`. Compare the returned commits with `git diff <upstream> HEAD -- <path>`. Inspect the exact upstream files with `git show <upstream>:<path>`. Check local edits separately. For historical or branch-specific questions, inspect the requested revision and name it.

- For audits, leave the checkout untouched. Fetching updates Git metadata only.
- Start new builds from the verified upstream commit. On a clean task branch that is only behind, fast-forward with `git merge --ff-only <upstream>` when authorized. Never move a production branch as part of this check.
- Preserve dirty or diverged work. Use a separate checkout for new work or compare changes before continuing an existing task. Never reset, stash, rebase or overwrite work to satisfy this check.
- If the fetch fails or the remote is unavailable, report the limitation. Do not present cached code as current.

## Local tools

- For a new checkout run `npm run workflow -- doctor`. Read `checkout` for the commit, Expo config, TypeScript availability and linked dependency folders. Use `git rev-parse HEAD` for the commit alone. A linked checkout stores a file at `.git`.
- Check tracked paths with `git ls-files -- 'pattern'` and search text with `git grep`. Quote brackets, parentheses and wildcards in zsh. Keep `path` out of loop variables as it controls the executable search path.
- Next.js route groups disappear from URLs. Include group folders when finding pages with `git ls-files -- 'web/src/app/*/page.tsx'`. The root page is under `(landing-page)`. Find tests by the source stem with a wildcard before the test suffix.
- Check the needed package in this worktree first. Use the lockfile for an isolated install when needed. Do not link another checkout's dependency directory into a release. Check imports in available Python runtimes before installing anything.
- Android identity is checked by `node scripts/check-android-release-integrity.js`. It reads `app.config.js`, the native build file and EAS config.
- A scope mismatch blocks release. Inspect unexpected and missing files, preserve unrelated changes and isolate the intended diff. If sources changed, refresh scope and journal and rerun the required gate. A local check alone grants no release permission.
- A copied native module may target another CPU. Check the Node platform and architecture and load the package from its owning folder. Use that folder's lockfile and optional dependencies for a fresh local install. Verify the import before a full render.
