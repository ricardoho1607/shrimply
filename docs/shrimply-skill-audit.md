# Shrimply Workflow Skills Source Audit

## What changed after the audit

The findings below describe the original sources. The shared checkout now has 11 skills.
Use the [task table](../AGENTS.md) to select them. The new
[release procedure](../.agents/skills/shrimply-release-shortcuts/SKILL.md) retains the
Cloudflare handoff, Firebase ordering, Android-only update and repair limits.
The compact gate stops after a standalone check. The full gate remains explicit-only.
The two retired personal skills and the project Claude entry point were removed.

Before the old TikTok skill was removed, a fresh Neon session saw 12 project skills. Astra listed 11 automatically and can
open the explicit full gate by its path. Both selected the standard check, web
explanation and Post 16 workflows correctly. The Benur v2 rebrand now handles all finished TikToks. The separate background template remains available.
The resource writer now points to Pondlight. Facebook output refuses overwrites.
The logo variants are left intact because different dimensions alone do not prove
a branding error. The farm analysis guide still requires read-only operations.
This change adds no data access or new role permissions.

### Cloud package

The installed 1.0.3 plugin is unchanged. Build a new private ZIP locally with
`python3 scripts/workflow/package-cloud-skills.py <original-1.0.3-folder> <new.zip>`.
The builder uses the original cloud role adapter and the local TypeSafe skill and
license. Version 1.0.4 points the 11 project skills at the checkout. It excludes
old personal rules and release snapshots. Its role settings remain unchanged.
Use only with a checkout containing the shared skills. Confirm cloud setup does
not overwrite tracked skills with old snapshots before activation. Publishing
and live cloud verification are separate steps.

## Scope and limitations

This audit reviews every custom Shrimply workflow skill across four source roots (20 skill folders covering 13 unique skill names):

1. **Reference checkout `.agents/skills/`** (3 skills): `shrimply-compact-release-gate`, `shrimply-release-gate`, `shrimply-resource-writer`.
2. **Reference checkout `.claude/skills/`** (1 skill): `shrimply-worktree`.
3. **User Codex skills (`~/.codex/skills/`)** (8 skills): `artifact-template-shrimply-tiktok-background`, `fbpost`, `fix-bugs-with-regression-tests`, `shrimply-analysis`, `shrimply-rebrand`, `shrimply-tiktok-video`, `tiktok-shrimply-rebrand`, `typesafe-ai`.
4. **Cloud plugin cache (`shrimply-cloud-workflows` v1.0.3 `skills/`)** (8 skills): mirrors of 7 local skills above plus cloud-only `shrimply-cloud-startup`.

**Exclusions and limits:**

- `codex-with-chatgpt` and `hybrid-coding-router` are treated as retiring and were excluded from source inspection. Built-in `.system/` skills were also excluded.
- This is a static source audit. Entry points (`SKILL.md`), `agents/openai.yaml`, references, HTML/CSS/TSX templates, helper scripts, and asset dimensions/hashes were inspected, and script syntax was checked (`node --check`, `python3 -m py_compile`). No live Firebase, Cloudflare, Vercel, Remotion, or image-generation runs were executed.
- Referenced repository paths were verified against the reference checkout, not against a remote `/workspace/shrimply` cloud container.
- Active worktree migrations by other contributors were observed as read-only context and left untouched.

---

## Executive summary and cross-cutting findings

### 1. High: Stale cloud plugin bundle (`v1.0.3`) conflicts with current release and routing policy
- **Vercel vs Cloudflare release conflict:** `cloud/shrimply-compact-release-gate` and `cloud/shrimply-cloud-startup` bundle a stale `references/repository-AGENTS.md` that still defines `SHIPALL`, `PUSHALL`, and `PUSHWEB` as Vercel production deployments (`legacy Vercel production command` on project `out`). Current repository `AGENTS.md` deploys production web via Cloudflare Worker `shrimply-web` and GitHub Actions (`.github/workflows/cloudflare.yml`) and forbids normal Vercel deployments.
- **Gate behavior conflict:** `cloud/shrimply-compact-release-gate/SKILL.md` omits the newer `Fix failed checks and continue` repair loop and `Workflow companion` guidance from the repository copy, causing hard-stop vs repair-and-continue divergence.
- **Retiring router conflict:** `cloud/shrimply-cloud-startup/references/personal-AGENTS.md` still directs agents to invoke `hybrid-coding-router` automatically for non-trivial coding, contradicting current user rules that restrict it to explicit requests and the planned retirement of that router.

### 2. High: Duplicate skill names and broken cloud path redirection
- Seven skill names are registered simultaneously in local/repo directories and in the cloud plugin cache (`artifact-template-shrimply-tiktok-background`, `fbpost`, `fix-bugs-with-regression-tests`, `shrimply-compact-release-gate`, `shrimply-release-gate`, `shrimply-resource-writer`, `typesafe-ai`).
- All seven cloud copies prepend a `Cloud resource resolution` block asserting that `/workspace/shrimply/.agents/skills/<skill-name>/SKILL.md` is authoritative. In the reference checkout, four of those skills (`artifact-template-shrimply-tiktok-background`, `fbpost`, `fix-bugs-with-regression-tests`, `typesafe-ai`) do not exist under `.agents/skills/` at all.
- Five newer or checkout-specific skills (`shrimply-analysis`, `shrimply-rebrand`, `shrimply-tiktok-video`, `tiktok-shrimply-rebrand`, `shrimply-worktree`) are missing from cloud plugin `v1.0.3`.

### 3. Medium: Trigger overlap and brand asset drift across visual skills
- **TikTok overlap:** `shrimply-tiktok-video` and `tiktok-shrimply-rebrand` both target vertical Shrimply TikTok MP4s. The reference checkout `AGENTS.md` skill selection table routes TikTok video work only to `shrimply-tiktok-video` and omits `tiktok-shrimply-rebrand` and `artifact-template-shrimply-tiktok-background`.
- **Social graphic overlap:** `shrimply-rebrand` claims "marketing pages, social graphics, banners and presentations", overlapping with `fbpost` and the TikTok skills.
- **Visual identity divergence:** Three distinct design systems exist across active skills: Pondlight (`shrimply-rebrand`: Georgia + Plus Jakarta Sans, `#082F4D`/`#07569D`/`#FFFCF5`), legacy social (`fbpost` and `artifact-template-shrimply-tiktok-background`: Plus Jakarta Sans, `#0F4C75`/`#3282B8`/`#BBE1FA`), and TikTok editorial (`shrimply-tiktok-video` and `tiktok-shrimply-rebrand`: Cormorant Garamond + DM Sans, `#123348`/`#286D98`/`#FCFBF9`).
- **Three different `shrimply-logo.png` binaries:** `artifact-template-shrimply-tiktok-background` bundles `1659x948` (506 KB), `fbpost` bundles `500x500` (88 KB), and `shrimply-rebrand` / `shrimply-tiktok-video` / `tiktok-shrimply-rebrand` share `1590x837` (437 KB). `shrimply-resource-writer/assets/icon.svg` is a generic red heart (`#F75858`), not a Shrimply mark.

### 4. Medium: Portability and runtime coupling
- **Harness-specific tool names:** `view_image` and `$imagegen` / `ImageGen` appear in `artifact-template-shrimply-tiktok-background`, `shrimply-tiktok-video`, `shrimply-cloud-startup`, and all 7 cloud headers, whereas `shrimply-rebrand` and `tiktok-shrimply-rebrand` use portable generic wording.
- **Runtime and OS assumptions:** `composite-logo.py` requires Pillow (`PIL`, absent in default system `python3`); `render_fbpost.cjs` requires `sharp` via `NODE_PATH` and host-installed fonts; `tiktok-shrimply-rebrand` assumes macOS Apple Silicon (`darwin-arm64` compositor `DYLD_LIBRARY_PATH`, Finder paths, "one Mac job at a time"); `shrimply-tiktok-video` uses an unpinned `npx --yes create-video@latest` call and a sibling relative link `../artifact-template-shrimply-tiktok-background/SKILL.md`.
- **Single-harness discovery:** `shrimply-worktree` lives only under `.claude/skills/`, so non-Claude harnesses only see it when linked from `AGENTS.md`.

### 5. Safety and privacy posture
- **Privacy (Good baseline):** No personal filesystem paths, usernames, personal emails, API tokens, or private keys were found in any audited skill. Minor operational metadata (production Android package name, rejected legacy package name, EAS project UUID, mention of a historical JKS in old Git history, and internal model codenames in cloud TOMLs) exists in release-gate and cloud-startup references.
- **Safety gaps:** Besides the stale Vercel release instructions in cloud skills, `shrimply-analysis` references `connect(projectId)` from `scripts/company-billing-admin.cjs` whose `request` helper is not read-only; `cloud/shrimply-cloud-startup` relies on prompt-only read-only restraint for planner roles; and `shrimply-tiktok-video` runs unpinned `npx --yes create-video@latest`.

---

## Per-skill overview matrix

| Skill | Audited roots | Cloud diff | Primary risk level | Key findings |
| --- | --- | --- | --- | --- |
| `shrimply-cloud-startup` | Cloud only | N/A | **High** | Stale Vercel release defs; retiring `hybrid-coding-router` auto-trigger; prompt-only planner read-only enforcement; hardcoded `/workspace/shrimply` paths |
| `shrimply-compact-release-gate` | Repo `.agents`, Cloud | **Major drift** | **High** | Cloud copy links stale Vercel defs and drops repair loop + workflow companion; local copy still lists Vercel in exclusions and `v2`-`v4` branch examples |
| `shrimply-release-gate` | Repo `.agents`, Cloud | Header only | **Medium** | Duplicate name; `gates.md` cites Vercel instead of Cloudflare and `v2`-`v4` branches; embeds non-secret operational IDs |
| `shrimply-resource-writer` | Repo `.agents`, Cloud | Header + `openai.yaml` | **Low-Medium** | Duplicate name; `openai.yaml` policy drift in cloud; generic red-heart `icon.svg`; does not link `shrimply-rebrand` Topic 24 infographic rule |
| `shrimply-worktree` | Repo `.claude` only | Absent | **Low** | Claude-only folder location; no `agents/openai.yaml`; clean and accurate checkout guidance |
| `artifact-template-shrimply-tiktok-background` | `~/.codex`, Cloud | Header only | **Medium** | Duplicate name; cloud header points to nonexistent `.agents/skills` path in reference checkout; Pillow dependency missing in default Python; unique logo binary; `$imagegen`/`view_image` lock-in |
| `fbpost` | `~/.codex`, Cloud | Header only | **Medium** | Duplicate name; broken cloud path claim; `sharp`/`NODE_PATH` + host font dependency; silent `--output` overwrite; unique `500x500` logo; overlap with `shrimply-rebrand` |
| `fix-bugs-with-regression-tests` | `~/.codex`, Cloud | Header only | **Low** | Duplicate name and broken cloud path claim; otherwise clean, portable, and safe |
| `shrimply-analysis` | `~/.codex` only | Absent | **Medium** | Non-read-only `connect(projectId)` helper hazard; relies on external PDF/spreadsheet skills when requested; strong analytical and privacy guardrails |
| `shrimply-rebrand` | `~/.codex` only | Absent | **Low-Medium** | Trigger overlap with `fbpost`/TikTok; minor ivory hex mismatch (`#fdfaf3` vs `#fffcf5`); external Google Fonts link in `pondlight.html`; template copy requires manual path and sample-data rewrite |
| `shrimply-tiktok-video` | `~/.codex` only | Absent | **Medium** | Trigger overlap with `tiktok-shrimply-rebrand`; unpinned `npx --yes create-video@latest`; sibling relative path to background skill; `ImageGen` tool reference; palette/font divergence from Pondlight |
| `tiktok-shrimply-rebrand` | `~/.codex` only | Absent | **Medium** | Trigger overlap with `shrimply-tiktok-video` and missing from repo `AGENTS.md` table; macOS ARM64 coupling; bundled Benur `index.tsx` template repeats sprite sheets despite strict unique-art-per-beat rule |
| `typesafe-ai` | `~/.codex`, Cloud | Header only | **Low** | Duplicate name and broken cloud path claim; third-party MIT skill requiring live `docs.typesafe.ai` fetches; no `agents/openai.yaml`; broad AI-brainstorm trigger |

---

## Per-skill source audit

### 1. `shrimply-compact-release-gate`
- **Sources:** Reference `.agents/skills/shrimply-compact-release-gate/` (`SKILL.md`, `agents/openai.yaml`) and cloud copy (adds `references/repository-AGENTS.md`).
- **Conflicts:** Cloud copy severely drifted. It replaces the repository `../../../AGENTS.md` link with a bundled `references/repository-AGENTS.md` that still deploys web to Vercel (`project out`), removes the `Fix failed checks and continue` repair rule, and drops the `Workflow companion` section. Even the local copy still lists "Vercel deployment" under Exclusions without mentioning Cloudflare, and still cites `v2` to `v3` / `v3` to `v4` instead of `v4.5`.
- **Portability:** Local `SKILL.md` links `../../../AGENTS.md`, which breaks if relocated outside `<repo>/.agents/skills/<name>/`.
- **Duplicate triggers:** Exact name collision between repo `.agents/skills/` and cloud plugin cache. `agents/openai.yaml` omits `policy.allow_implicit_invocation` (acceptable since shortcuts invoke it, but explicit policy is clearer).
- **Privacy and safety:** No secrets or personal paths. Embeds production Android package ID and EAS project UUID (public app metadata, matches `scripts/check-android-release-integrity.js`). Cloud copy creates a real deployment hazard if invoked during `PUSHWEB`/`PUSHALL`/`SHIPALL`.

### 2. `shrimply-release-gate`
- **Sources:** Reference `.agents/skills/shrimply-release-gate/` (`SKILL.md`, `agents/openai.yaml`, `references/gates.md`) and cloud copy (adds cloud header; `gates.md` and `openai.yaml` identical).
- **Conflicts:** `references/gates.md` sections 11 and 15 say "Do not deploy to Vercel" / "deploy Vercel" without mentioning Cloudflare Workers or `.github/workflows/cloudflare.yml`. Examples cite `v2`, `v3`, `v4`.
- **Portability:** Assumes local Java 21 + `npx firebase-tools` emulator (`demo-shrimply`) and `node --test functions/*.test.js`. Cloud header hardcodes `/workspace/shrimply/.agents/skills/...` and `view_image`.
- **Duplicate triggers:** Exact name collision with cloud plugin cache. Local `agents/openai.yaml` properly sets `policy.allow_implicit_invocation: false`.
- **Privacy and safety:** Strong safety posture (read-only validation, never tests Firestore rules against production, blocks dirty worktrees, forbids weakening checks). Embeds production Android package ID, rejected legacy package ID, EAS project UUID, and a note that an old upload JKS exists in historical Git history (no secret values, but internal operational detail).

### 3. `shrimply-resource-writer`
- **Sources:** Reference `.agents/skills/shrimply-resource-writer/` (`SKILL.md`, `agents/openai.yaml`, `assets/icon.svg`, `references/article-template.md`, `evidence-and-safety.md`, `shrimply-feature-map.md`) and cloud copy.
- **Conflicts:** Cloud `agents/openai.yaml` drops `policy.products` (`chatgpt`, `codex`, `api`, `atlas`) and changes `assets/icon.svg` to `./assets/icon.svg`. `SKILL.md` does not reference `shrimply-rebrand`'s Topic 24 Pondlight infographic template, even though global rules and `AGENTS.md` require pairing both skills for new web topics.
- **Assets and freshness:** `assets/icon.svg` is a generic red heart (`#F75858`), not a Shrimply icon. `references/shrimply-feature-map.md` covers core farm modules but does not list newer surfaces (such as Orson AI, disease alerts, or equipment maintenance) if those are meant to be linkable.
- **Duplicate triggers:** Exact name collision between repo `.agents/skills/` and cloud plugin cache.
- **Privacy and safety:** Strong aquaculture safety rules (separates observed signs from causes, bans visual disease diagnosis, requires local-authority and professional safeguards for chemicals/dosages, bans invented claims or guarantees). No personal paths or secrets.

### 4. `shrimply-worktree`
- **Sources:** Reference `.claude/skills/shrimply-worktree/SKILL.md` (no `agents/openai.yaml`, no references or scripts, absent from cloud `v1.0.3`).
- **Conflicts:** None with current `AGENTS.md`; all referenced commands (`npm run workflow -- doctor`, `node scripts/check-android-release-integrity.js`) and Next.js `(landing-page)` notes match the checkout.
- **Portability:** Stored only under `.claude/skills/`, so Codex or other harnesses that scan `.agents/skills/` will not auto-discover it unless they follow the link in `AGENTS.md`. Mentions zsh-specific quoting and `path` variable avoidance (fine for macOS, minor shell specificity).
- **Duplicate triggers:** None.
- **Privacy and safety:** Clean. Explicitly enforces worktree dependency isolation ("Do not link another checkout's dependency directory into a release") and states that local checks grant no release permission.

### 5. `artifact-template-shrimply-tiktok-background`
- **Sources:** `~/.codex/skills/artifact-template-shrimply-tiktok-background/` (`SKILL.md`, `agents/openai.yaml`, `artifact-template.json`, 4 PNG assets, `scripts/composite-logo.py`) and cloud copy (adds cloud header; all other files byte-identical).
- **Conflicts:** Cloud header claims the authoritative copy is at `/workspace/shrimply/.agents/skills/artifact-template-shrimply-tiktok-background/`, which does not exist in the reference checkout. Visual theme uses legacy off-white/navy palette (`#0F4C75`, `#3282B8`, `#BBE1FA`) and Plus Jakarta Sans look, differing from both Pondlight (`shrimply-rebrand`) and the Cormorant Garamond + DM Sans typography used when `shrimply-tiktok-video` reuses it. Bundles a `1659x948` logo PNG that differs from the `1590x837` Pondlight logo and `500x500` `fbpost` logo.
- **Portability:** Hardcodes `view_image` and `$imagegen`. `scripts/composite-logo.py` passes syntax check (`py_compile`) but imports `PIL` (Pillow), which is not installed in default system `python3`, while `SKILL.md` assumes a "bundled Python runtime".
- **Duplicate triggers:** Exact name collision with cloud plugin cache; partial overlap with `shrimply-tiktok-video` and `shrimply-rebrand`.
- **Privacy and safety:** Good. `composite-logo.py` refuses to overwrite existing output (`FileExistsError`), does no shell execution, and `SKILL.md` forbids publishing or implying automatic farm-record saving. No personal paths or secrets.

### 6. `fbpost`
- **Sources:** `~/.codex/skills/fbpost/` (`SKILL.md`, `agents/openai.yaml`, 3 PNG assets, `scripts/render_fbpost.cjs`) and cloud copy (adds cloud header; all other files byte-identical).
- **Conflicts:** Cloud header points to `/workspace/shrimply/.agents/skills/fbpost/` (absent in reference checkout). Overlaps with `shrimply-rebrand` ("social graphics") while using legacy colors (`#0F4C75`, `#3282B8`, `#BBE1FA`) and a distinct `500x500` logo PNG (`88 KB`) instead of the `1590x837` Pondlight mark.
- **Portability:** `scripts/render_fbpost.cjs` passes `node --check`, but requires `sharp` via `NODE_PATH` (printing a Codex-specific error message on failure) and embeds SVG `<text>` referencing `Plus Jakarta Sans, Avenir Next, Helvetica Neue, Arial, sans-serif` without bundling font files, so Linux/cloud renders can silently fall back to generic sans-serif metrics.
- **Duplicate triggers:** Exact name collision with cloud plugin cache; overlaps with `shrimply-rebrand`.
- **Privacy and safety:** Good XML escaping (`xml()`), validates `--media` existence, preserves exact screenshots, bans em dashes, and forbids posting without explicit authorization. Minor script gap: `render_fbpost.cjs` silently overwrites `--output` and silently ignores unknown CLI flags.

### 7. `fix-bugs-with-regression-tests`
- **Sources:** `~/.codex/skills/fix-bugs-with-regression-tests/` (`SKILL.md`, `agents/openai.yaml`) and cloud copy (adds cloud header; `openai.yaml` identical).
- **Conflicts:** Cloud header points to `/workspace/shrimply/.agents/skills/fix-bugs-with-regression-tests/` (absent in reference checkout) and references `view_image`.
- **Portability:** Local copy is completely harness-agnostic, concise, and portable.
- **Duplicate triggers:** Exact name collision between `~/.codex/skills/` and cloud plugin cache.
- **Privacy and safety:** Strong engineering discipline (reproduce first, never weaken assertions, report gaps honestly). No privacy or safety defects.

### 8. `shrimply-analysis`
- **Sources:** `~/.codex/skills/shrimply-analysis/` (`SKILL.md`, `agents/openai.yaml`, `references/source-and-metrics.md`, `treatment-investigation.md`, `reports-and-checks.md`). Absent from cloud `v1.0.3` and reference `.agents/skills/`.
- **Conflicts:** None with other skills (explicitly excludes software debugging, resource articles, and diagnosis). All referenced repository helpers (`scripts/company-billing-admin.cjs`, `shared/pondCalculations.ts`, `shared/harvestCalculations.ts`, `shared/reportingIntegrity.ts`, `shared/financeIntegrity.ts`, `shared/financeExpenseAllocation.ts`, `shared/harvestProfitability.ts`, `web/src/lib/cycleReport.ts`, `app/services/cycleReportService.ts`) exist in the reference checkout.
- **Portability:** `reports-and-checks.md` defers PDF/workbook deliverables to "the available PDF skill" and "the available spreadsheet skill", which may not be installed in every harness.
- **Duplicate triggers:** None.
- **Privacy and safety:** Very strong analytical rigor and privacy guardrails (forbids hardcoding company/project IDs, storing credentials or private farm exports in the skill, altering farm data without authorization, or turning observational analysis into diagnosis/dosing orders). **Key safety gap:** `source-and-metrics.md` directs repository-backed reads through `connect(projectId)` in `scripts/company-billing-admin.cjs`, noting that its `request` helper is not inherently read-only. That relies on prompt compliance rather than a read-only code boundary.

### 9. `shrimply-rebrand`
- **Sources:** `~/.codex/skills/shrimply-rebrand/` (`SKILL.md`, `agents/openai.yaml`, 11 `.webp` reference illustrations, `1590x837` `shrimply-logo.png`, `references/illustrations.md`, `theme.md`, `pondlight.css`, `pondlight.html`, `references/web-topic/{approved.jpg,index.html,jakarta.ttf,ponds.png}`). Absent from cloud `v1.0.3`.
- **Conflicts:** Trigger wording ("social graphics") overlaps with `fbpost` and TikTok skills, whose palettes and fonts differ from Pondlight. Minor internal color drift: `references/web-topic/index.html` uses `#fdfaf3` as body background while `pondlight.css` and `theme.md` specify ivory `#FFFCF5`. All four referenced website CSS files exist in the reference checkout.
- **Portability:** `SKILL.md` uses portable generic tool phrasing ("available image viewer", "available native image generation tool"). However, `references/pondlight.html` loads `fonts.googleapis.com` (fails offline), and `references/web-topic/index.html` hardcodes `../../assets/shrimply-logo.png` plus sample Bahasa Indonesia labels/values injected via inline `insertAdjacentHTML`, with no export helper script to validate dimensions or guard against leftover sample data.
- **Duplicate triggers:** Overlaps with `fbpost` and `tiktok-shrimply-rebrand` on social visual requests.
- **Privacy and safety:** Good. Forbids real outbreak claims or farm coordinates on illustrative maps, requires labeling sample data, and preserves accurate technical diagrams and verified facts.

### 10. `shrimply-tiktok-video`
- **Sources:** `~/.codex/skills/shrimply-tiktok-video/` (`SKILL.md`, `agents/openai.yaml`, `1590x837` `shrimply-logo.png`, `references/closing-slide.png`, `feeding-rate.webp`, `references/remotion/{remotion.config.ts,src/Composition.tsx,src/Root.tsx,src/feeding-rate.css}`). Absent from cloud `v1.0.3`.
- **Conflicts:** Directly overlaps with `tiktok-shrimply-rebrand`. Reference checkout `AGENTS.md` routes all finished TikTok videos to `shrimply-tiktok-video`, leaving `tiktok-shrimply-rebrand` undocumented there. Uses Cormorant Garamond + DM Sans and `#123348`/`#286D98`, diverging from Pondlight (`Georgia` + `Plus Jakarta Sans`).
- **Portability:** Links `../artifact-template-shrimply-tiktok-background/SKILL.md` via a relative sibling path (breaks if skills are separated). References `ImageGen` by name and requires `ffprobe`/`ffmpeg` on PATH.
- **Duplicate triggers:** Overlaps with `tiktok-shrimply-rebrand` and `artifact-template-shrimply-tiktok-background`.
- **Privacy and safety:** Runs `npx --yes create-video@latest --yes --blank` (unpinned network code download/execution during scaffolding). Good disk hygiene (`node_modules` cleanup after render verification) and explicit publishing gate.

### 11. `tiktok-shrimply-rebrand`
- **Sources:** `~/.codex/skills/tiktok-shrimply-rebrand/` (`SKILL.md`, `agents/openai.yaml`, `references/benur-v2.png`, `assets/remotion/{package.json,package-lock.json,licenses,public/*.woff2,public/benur.png,public/farm.png,public/shrimply-logo.png,src/feeding-rate.css,src/index.tsx}`). Absent from cloud `v1.0.3`.
- **Conflicts:** Overlaps with `shrimply-tiktok-video` (and omits an entry in reference `AGENTS.md` skill selection). **Internal template contradiction:** `SKILL.md` mandates "Never show the same illustration twice in a video", yet its bundled `assets/remotion/src/index.tsx` uses a 2-image sprite-sheet selector (`benur.png`, `farm.png`) that repeats artwork across 15 beats and hardcodes Benur-specific animations (bubbles on `index === 1`, fixed coordinates for `gut`/`swim`/`time`). While `SKILL.md` warns authors to replace it, the template remains an error-prone starting point.
- **Portability:** Tightly coupled to macOS Apple Silicon ("one Mac job at a time", `DYLD_LIBRARY_PATH` pointing to `node_modules/@remotion/compositor-darwin-arm64`, "Finder paths"). Refers to "the personal Shrimply Rebrand illustration guide" in prose rather than a stable skill reference. Bundles ~6.1 MB of sample PNGs and a 141 KB `package-lock.json` (`remotion@4.0.548`, `react@19.3.1`).
- **Duplicate triggers:** Overlaps with `shrimply-tiktok-video` and `shrimply-rebrand`.
- **Privacy and safety:** Strong privacy/publishing rules (default silent, keep local files private, require explicit user authorization before publishing, uploading, or messaging another thread, bans em dashes, cleans up `node_modules` after verification).

### 12. `typesafe-ai`
- **Sources:** `~/.codex/skills/typesafe-ai/` (`SKILL.md`, `LICENSE` MIT) and cloud copy (adds cloud header; `LICENSE` identical). No `agents/openai.yaml`.
- **Conflicts:** Cloud header points to `/workspace/shrimply/.agents/skills/typesafe-ai/` (absent in reference checkout) and mentions `view_image`. Third-party general SDK skill rather than a Shrimply domain workflow.
- **Portability:** Relies on live internet access to `https://docs.typesafe.ai/llms.txt` and `.md` doc pages, with an explicit offline fallback ("use available local docs or installed SDK types, state that limitation"). Missing `agents/openai.yaml` metadata.
- **Duplicate triggers:** Exact name collision with cloud plugin cache. Broad trigger wording ("when brainstorming what AI could make possible in an app") could fire on generic Orson AI feature ideation if not scoped.
- **Privacy and safety:** Clean. Explicitly advises keeping API credentials server-side in web apps and validating model decisions against real domain data.

### 13. `shrimply-cloud-startup`
- **Sources:** Cloud plugin cache `v1.0.3` only (`SKILL.md`, `agents/openai.yaml`, `references/personal-AGENTS.md`, `references/repository-AGENTS.md`, `references/agents/{brain-sol,brain-astra,worker-luna}.toml`).
- **Conflicts:**
  - `references/repository-AGENTS.md` conflicts with repo `AGENTS.md` on production web releases (Vercel `project out` vs Cloudflare `shrimply-web` GitHub Actions).
  - `references/personal-AGENTS.md` conflicts with current global rules by auto-enabling the retiring `hybrid-coding-router` skill.
  - `SKILL.md` references Vercel plugins and desktop Antigravity/Gemini bridges alongside codename models (`gpt-6.1-sol`, `gpt-6-astra`, `gpt-6-luna`) in bundled TOML files.
- **Portability:** Hardcodes cloud-only container paths (`/workspace/shrimply`, `/workspace/shrimply-capabilities/CAPABILITY_INDEX.md`, `/workspace/shrimply/.agents/skills/`, `/workspace/shrimply/.codex/agents/`) and `view_image`.
- **Duplicate triggers:** Scoped to Shrimply Codex Cloud sessions; still loaded into local plugin cache where its bundled `AGENTS.md` copies can confuse local agents if read out of context.
- **Privacy and safety:** Explicitly discloses a key **safety gap**: `brain-sol.toml` and `brain-astra.toml` specify `sandbox_mode = "read-only"`, but the cloud delegation adapter inherits parent write permissions and relies on prompt instructions rather than enforced isolation. No secrets or personal filesystem paths are present.

---

## Original recommendations for review

1. **Retire or rebuild cloud plugin `shrimply-cloud-workflows` (`v1.0.3`) and eliminate duplicate skill registrations:**
   - Remove stale `references/repository-AGENTS.md` (Vercel deploy) and `references/personal-AGENTS.md` (auto `hybrid-coding-router`) from `shrimply-cloud-startup` and `shrimply-compact-release-gate`.
   - Stop bundling stale duplicate copies of repo/local skills in the cloud plugin cache (or regenerate the plugin from one canonical source tree so all 7 mirrored skills match local copies and only redirect to `.agents/skills/` paths that actually exist).
   - Remove retiring `hybrid-coding-router` and obsolete model codename TOML references from `shrimply-cloud-startup` if the cloud workflow is retained.
2. **Update release-gate skills for Cloudflare and `v4.5`:**
   - Update `shrimply-compact-release-gate/SKILL.md` and `shrimply-release-gate/references/gates.md` to reference Cloudflare Workers / `.github/workflows/cloudflare.yml` (keeping Vercel only as rollback) and current branch naming (`v4.5` instead of `v2`-`v4`).
   - Add explicit `policy` settings to `shrimply-compact-release-gate/agents/openai.yaml`.
3. **Clarify creative skill triggers, consolidate logos, and update repo skill routing:**
   - Update `AGENTS.md` skill selection table to disambiguate `shrimply-tiktok-video` (legacy paper layout) vs `tiktok-shrimply-rebrand` (Pondlight Benur v2 portrait) and `artifact-template-shrimply-tiktok-background`, and clarify `shrimply-rebrand` vs `fbpost` for Facebook graphics.
   - Standardize on one canonical `shrimply-logo.png` (`1590x837`) across `artifact-template-shrimply-tiktok-background`, `fbpost`, `shrimply-rebrand`, and TikTok skills, and replace the red-heart `icon.svg` in `shrimply-resource-writer`.
   - Cross-link `shrimply-rebrand`'s Topic 24 Pondlight infographic requirement from `shrimply-resource-writer/SKILL.md`.
4. **Fix portability and helper safety edges:**
   - Add a dedicated read-only Firestore reader helper for `shrimply-analysis` instead of reusing the read/write `connect(projectId)` from `scripts/company-billing-admin.cjs`.
   - Replace harness-specific tool names (`$imagegen`, `ImageGen`, `view_image`) with generic descriptions across `artifact-template-shrimply-tiktok-background` and `shrimply-tiktok-video`.
   - Pin Remotion scaffolding in `shrimply-tiktok-video` (avoid `npx --yes create-video@latest`) and document/check Pillow (`composite-logo.py`) and `sharp`/font (`render_fbpost.cjs`) prerequisites plus overwrite protection in `render_fbpost.cjs`.
   - Refactor `tiktok-shrimply-rebrand/assets/remotion/src/index.tsx` into a neutral 1-art-per-beat template and generalize its macOS `darwin-arm64` `ffprobe`/`ffmpeg` fallback instructions.
   - Move or mirror `shrimply-worktree` into the canonical shared skills location (`.agents/skills/`) so all harnesses discover it uniformly.
