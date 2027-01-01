# Guardrails

- Natural internal links only, where they fit the sentence. Never forced.
- Indexing always reported as requested, indexed, and not yet indexed, three separate counts per engine. Requesting is not proof of indexing.
- No invented claims, prices, reviewers, testimonials, or farm cases. Free up to 10 ponds is the only pricing claim unless verified pricing is given in the task.
- No em dash character anywhere in copy, captions, or handovers. Use commas, full stops, or reword.
- Reply in plain English with short sentences.
- Pushweb only when Ricardo or Orson says so. Never deploy, commit to v4.6, or request indexing on an audit or research ask.
- The daily SEO queue keeps running unless Ricardo says pause. Recommendations do not override the queue.
- Permissions by task: read-only for audits and research, full access only when building or pushing.
- Reasoning by task: High for audits and data decisions, Medium for routine builds.
- Build in a separate worktree off v4.6. Merging requires separate permission and the pushweb gate.
- Final report always names what changed, the commit, live URLs, exact file names and Finder paths for anything saved, and the thread title.

# Shared instructions for Astra and Neon

Before investigating bugs, auditing features, answering current behaviour questions or starting or resuming development, run `npm run workflow -- freshness` once per task. Repeat after a handoff or when newer work may have landed. Use the returned upstream commit for current behaviour, even when local work is ahead or dirty. If behind or diverged, follow the [worktree guide](.agents/skills/shrimply-worktree/SKILL.md) before editing. A failed fetch means latest source is unverified. Check deployment separately before claiming a fix is live.

Read the matching `.agents/skills/<name>/SKILL.md` before starting that task. Use this checkout over personal or plugin copies. Load supporting references as needed. If required instructions are missing, report the gap. Never substitute an old release procedure.
For work in `web/`, check local Next.js guidance and the relevant installed Next.js docs before writing code.

| Task | Skill |
| --- | --- |
| Fresh checkout, path discovery or release scope | shrimply-worktree |
| Diagnose and fix a bug | fix-bugs-with-regression-tests |
| Plan, write, revise or audit aquaculture pages | shrimply-resource-writer |
| New web resource or SEO topic, Pondlight branding | shrimply-rebrand, plus the writer for aquaculture |
| Farm, pond or crop records | shrimply-analysis |
| Facebook graphic | fbpost |
| TikTok background only | artifact-template-shrimply-tiktok-background |
| Create or revise any Shrimply TikTok video | tiktok-shrimply-rebrand |
| Standalone pre-push check | shrimply-compact-release-gate |
| Explicit full release certification | shrimply-release-gate |
| PUSHWEB, PUSHALL or SHIPALL | shrimply-release-shortcuts and shrimply-compact-release-gate |
| CLEAR, CLEARALL or cleaning up finished threads and merged worktrees | shrimply-thread-cleanup |

# Permissions and tools

- Skills grant no permissions. Only an explicit release request starts a release shortcut (case-insensitive), and only an explicit cleanup request (`CLEAR` or `CLEARALL`) starts thread and worktree cleanup. Checks, explanations and edits never authorize a release or cleanup. Never skip a failed gate or delete unmerged work without explicit confirmation.
- Follow the [release procedure](.agents/skills/shrimply-release-shortcuts/SKILL.md). PUSHWEB covers web only. PUSHALL and SHIPALL include affected Firebase targets before Git push and Android OTA after Cloudflare handoff. Vercel is rollback only. No branch merges or iOS releases by default.
- Run `npm run workflow -- doctor` for checkout readiness. Before progress headings or hybrid worker inputs, check `npm run workflow -- agent-inputs`. This does not authorize delegation.
- Use the Node version in `.nvmrc` and the current executable for child checks. Keep tests serial by default. Share the worker budget for opt-in parallel runs.
- Keep handoffs to the goal, files, acceptance criteria, checks and unresolved issues. See [fleet evals](evals/fleet/README.md) and run `node --test scripts/workflow/skills.test.cjs` for skill changes.
