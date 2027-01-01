---
name: shrimply-thread-cleanup
description: Follow Shrimply CLEAR or CLEARALL on explicit request to settle and archive finished Codex and Antigravity threads and clean up merged worktrees, branches, and disposable caches. Reading or editing this skill grants no cleanup permission.
---

# Thread and worktree cleanup shortcuts

`CLEAR` and `CLEARALL` are saved Shrimply cleanup shortcuts, not shell executables. Interpret them case-insensitively when explicitly requested by the user. A request to read, explain, audit, or edit this skill grants no permission to archive threads or delete files. If the user asks for a preview or dry run, inspect and report candidates only without changing anything.

This skill works across both Astra (Codex) and Neon (Antigravity) inside T3 Code. Keep `PUSHWEB`, `PUSHALL`, and `SHIPALL` separate. Cleanup never commits to `v4.6`, merges branches, pushes, or deploys.

## Shortcuts

- **`CLEAR` (or `CLEARTHREAD` / "clear this thread")**: Clears the current thread and any related Codex or Antigravity threads for the same task (direct child/delegated subagent threads, parent or sibling threads sharing the same worktree, branch, or PR, plus any related thread named by the user). Removes its safely merged worktree, merged branch, and disposable caches, and reports how many GB of data were cleared.
- **`CLEARALL` (or "clear all finished threads")**: Audits and clears all finished Shrimply threads (both Codex and Antigravity) whose work is safely merged or has no unmerged changes, along with their merged worktrees, stale branches, orphaned worktree folders, and safe disposable caches, and reports how many GB of data were cleared.

## Hard safety rules

Never bypass these checks unless the user explicitly asks to discard a named unmerged branch or dirty worktree:

1. **Refresh upstream first:** Run `npm run workflow -- freshness` (see [the worktree guide](../shrimply-worktree/SKILL.md)). If fetching `origin/v4.6` fails, stop before deleting any worktree or branch because merge status is unverified.
2. **Protect the primary checkout and core branches:** Never remove the primary project root checkout (from `t3_worktree_status.projectWorkspaceRoot` or the parent of `git rev-parse --git-common-dir`, normally `/Users/ricardoho/Desktop/Shrimply`). Never delete `v4.6`, `main`, `master`, or the branch checked out in the primary root.
3. **Never delete unmerged commits:** Only remove a worktree or branch when verified safe against `origin/v4.6`:
   - Exact ancestor: `git -C "$ROOT" merge-base --is-ancestor "$BRANCH" origin/v4.6`, OR
   - Zero commits ahead of `origin/v4.6` (`git -C "$ROOT" rev-list --count "origin/v4.6..$BRANCH"` is `0`), OR
   - Patch-equivalent or confirmed squash-merged: `git -C "$ROOT" cherry origin/v4.6 "$BRANCH"` shows no `+` commits, OR `git -C "$ROOT" diff "origin/v4.6...$BRANCH"` is empty, OR a matching PR is confirmed `MERGED` via `gh pr list --head "$BRANCH" --state merged`.
   - If unmerged commits remain, skip removing that worktree and branch and report it clearly.
4. **Never delete dirty worktrees:** Run `git -C "$WT" status --porcelain`. If there are modified tracked files or non-disposable untracked files (source code, docs, scripts, or saved assets), skip that worktree and report the dirty files.
5. **Never touch active or protected threads:** Skip any thread whose status is `running`, `starting`, `queued`, `preparing`, or `waiting` (other than the current thread finishing `CLEAR`). During `CLEARALL`, skip `pinned` or `snoozed` threads unless the user explicitly names them. Never remove a worktree while another active unarchived thread is still attached to it.
6. **Protect user deliverables, secrets, and provider databases:** Never delete saved user outputs in `output/`, `.env*`, credentials, keystores, certificates, or active release journals in `.workflow-state/` (`handoffReady: true` or incomplete release state). Never edit or delete `~/.t3/userdata/statev2.sqlite`, `~/.codex/*.sqlite`, `~/.codex/sessions/`, or `~/.codex/archived_sessions/`.

## Step-by-step workflow

### 1. Inspect current state and threads

1. Run `npm run workflow -- freshness` to confirm `origin/v4.6` is current and note `$ROOT` (the main repo root, parent of `git rev-parse --git-common-dir`).
2. Call `t3_worktree_status` to get the current thread's `worktreePath`, `branch`, and `projectWorkspaceRoot`.
3. Call `t3_thread_list` with `archived: false` and `includeSubagents: true` (paginate with `cursor` as needed). This returns both Codex (Astra) and Antigravity (Neon) threads in the Shrimply project along with `currentThreadId`.
4. Read the current thread with `t3_thread_read({ threadId: currentThreadId, limit: 1 })` to inspect `branch`, `worktreePath`, `parentThreadId`, and `linkedPullRequest`.
5. Build the target thread set:
   - For **`CLEAR`**: Include the current thread, any thread whose `parentThreadId` matches the current thread (or vice versa), any sibling thread sharing the same `worktreePath`, `branch`, or `linkedPullRequest` (use `t3_thread_search` with the branch or topic name if needed, then `t3_thread_read(..., limit: 1)` to confirm), and any thread explicitly named by the user.
   - For **`CLEARALL`**: Include every non-archived thread in the project with a terminal status (`completed`, `cancelled`, `interrupted`, or `settled: true`) that is not pinned or snoozed, plus any subagents attached to those threads. Always inspect `t3_thread_read(..., limit: 1)` for each candidate so its `worktreePath` and `branch` are verified before touching disk.

### 2. Inspect worktrees, branches, and disk bloat

Run inspection commands from `$ROOT` (never relying on a worktree you plan to delete):

1. List all worktrees with `git -C "$ROOT" worktree list --porcelain`.
2. For each candidate worktree (excluding `$ROOT` itself):
   - Confirm no active, skipped, or unrelated unarchived thread uses that `worktreePath`.
   - Check merge status against `origin/v4.6` and working tree cleanliness (`git -C "$WT" status --porcelain`).
   - Measure size before removal (`du -sk "$WT"` and `du -sk` on every disposable cache or orphaned folder to be deleted) and sum the total kilobytes cleared so you can report exact space freed in GB (`total_kb / 1048576`, formatted to 2 decimal places, e.g. `2.45 GB` or `0.14 GB`).
   - Note that removing a merged worktree automatically reclaims its full copy of `node_modules/`, `web/node_modules/`, `functions/node_modules/`, `web/.next/`, `.expo/`, `.wrangler/`, `cloudflare/output/`, `tmp/`, `web/test-results/`, `qa-reports/`, `artifacts/`, and `.workflow-state/` (often 1 to 2.5 GB each).
3. For **`CLEARALL`**, also check for:
   - Merged local task branches (`t3/*`, `codex/*`) that have no remaining worktree and are safely merged into `origin/v4.6`.
   - Orphaned directories under `~/.t3/worktrees/Shrimply/` (and `~/.codex/worktrees/` if present) not listed by `git worktree list` and not attached to any active thread. Verify they contain no uncommitted source files before removing; otherwise report them as skipped.
4. Check disposable caches in any kept checkout only when safe and not in use by a running build, dev server, or pending release:
   - Task-specific scratch files in `tmp/`, `web/test-results/`, `qa-reports/`, `cloudflare/output/`, and `.wrangler/tmp/`.
   - Clean `.workflow-state/` only when no pending release journal exists.
   - Never delete `output/` deliverables or reports saved for the user.

### 3. Clean up related threads and non-current worktrees first

1. For every target thread **other than the current thread** (Codex and Antigravity alike):
   - Call `t3_thread_organize({ threadId, action: "settle" })` if not already settled.
   - Call `t3_thread_organize({ threadId, action: "archive" })`.
2. If `ANTIGRAVITY_LS_ADDRESS` and `ANTIGRAVITY_CSRF_TOKEN` are set and matching standalone Antigravity conversations exist outside T3 for the same finished task, archive them via `ConversationService/UpdateConversation` (`{"annotations": {"archived": true}}`). Never call `DeleteConversation` unless explicitly requested.
3. For each verified safe worktree **other than the current thread's worktree**:
   - Remove the worktree from `$ROOT`: `git -C "$ROOT" worktree remove "$WT"`. If Git refuses only because of ignored caches (such as `node_modules/` or `web/.next/`) after you already verified `git -C "$WT" status --porcelain` is clean, use `git -C "$ROOT" worktree remove --force "$WT"`.
   - Delete its verified merged local branch: `git -C "$ROOT" branch -d "$BRANCH"` (use `-D` only when confirmed squash-merged or empty-diff against `origin/v4.6` with zero unmerged work).
   - Delete a matching remote task branch (`origin/t3/...` or `origin/codex/...`) only if it exists on `origin`, is confirmed merged into `origin/v4.6`, and has no open PR (`gh pr list --head "$BRANCH" --state open`). Skip if unverified.
4. Run safe Git maintenance from `$ROOT`:
   - `git -C "$ROOT" worktree prune`
   - `git -C "$ROOT" remote prune origin`
   - `git -C "$ROOT" gc --auto` (never `git gc --prune=now`)

### 4. Remove the current thread's worktree last, then archive this thread

If the current thread is attached to a linked worktree that passed every safety check above:

1. Because deleting your own working directory breaks later shell commands in the same turn, remove the current worktree, delete its merged branch, and run `git worktree prune` in **one final chained shell command** executed from `$ROOT`:
   ```sh
   cd "$ROOT" && git worktree remove "$CURRENT_WT" && git branch -d "$CURRENT_BRANCH" && git worktree prune
   ```
   (Use `--force` on `worktree remove` only for verified clean ignored caches, and `-D` on `branch` only for verified squash-merged or empty-diff branches.)
2. Do not run further shell commands after removing `$CURRENT_WT`.
3. Call `t3_thread_organize({ action: "archive" })` (without `threadId`) so the current thread archives cleanly at turn end. If the user asked only to settle without archiving, use `action: "settle"` instead.

### 5. Report results clearly

Keep the final report short and factual in plain English, and always put the total GB cleared near the top for both `CLEAR` and `CLEARALL`:

- **Total data cleared:** Always report the exact total in GB (2 decimal places, e.g. `4.82 GB cleared`, or `0.00 GB cleared` if nothing on disk was removed; you may also add MB in parentheses for small amounts like `0.14 GB (142 MB)`).
- **Threads cleared:** Each settled/archived thread with its verbatim T3 link and provider (Codex or Antigravity).
- **Worktrees and branches removed:** Exact worktree paths, deleted local/remote branches, and GB freed per item.
- **Caches and Git maintenance:** Disposable caches cleaned, orphaned folders removed (with GB freed), and `worktree prune` / `remote prune` / `gc --auto` result.
- **Skipped items:** Any thread, worktree, or branch left untouched and the exact reason (for example: unmerged commits, dirty files, running, or pinned).
