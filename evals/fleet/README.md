# Shrimply agent eval

Codex passed **72 of 90** first decisions before the changes and **90 of 90** after them.
This covers 30 small cases in three orders. It measures tool choices and argument quality.
Repeated trials share the same examples. The result does not predict the success rate for entire jobs.

## Run it

Use the repository's Node version and work from the project root. The first command regrades the saved
answers without calling a model. The second checks that the old operations still produce their
recorded errors. The third checks the corrected operations and release guards.

```sh
node evals/fleet/compare.cjs
node evals/fleet/replay.cjs
node --test scripts/workflow/*.test.cjs evals/fleet/*.test.cjs
```

For a fresh comparison, use a logged-in Codex CLI. These commands consume model allowance.
Each full profile makes 21 calls, one per suite per trial. Use new run names to keep old evidence.

```sh
cd evals/fleet
node run.cjs baseline 3 all before-1
node run.cjs candidate 3 all after-1
node compare.cjs before-1 after-1
```

For a quick iteration use `node run.cjs candidate 1 checkout,worker small-1`.
Set `EVAL_JOBS` from 1 to 10 for the decision runs. The default is 4. Set `EVAL_MODEL` to
choose a Codex model. Match the model, CLI, trial count and suites on both sides.
The runner saves completed batches and stops queuing work on detected quota errors.
The comparison rejects incomplete runs, changed case or scoring files, and altered scores.
It exits unsuccessfully on any newly failed decision. Read individual answers in `results/`.

## Edit it

1. Put a short, sanitized task in [cases.json](cases.json). Group similar cases by suite.
   To add a tool, describe its arguments in [baseline/tools.json](baseline/tools.json).
2. Add an independent check in [score.cjs](score.cjs) and a bad example in
   [score.test.cjs](score.test.cjs). Add a fixed, offline reproduction to
   [replay.cjs](replay.cjs) where practical. Never execute an answer as shell code.
3. Copy [candidate/profile.json](candidate/profile.json) into another named folder.
   Paths are relative to this eval directory. Each layer can combine several files.
   Omitted layers use the baseline. Change one thing first and compare it to the same baseline.
4. Keep cases and graders fixed during comparison. Inspect changed answers, then test a fresh
   task without putting the new instructions in the question.

| Layer | Where to edit |
| --- | --- |
| Agent instructions | [guidance/system.md](guidance/system.md), passed as Codex developer instructions |
| Project rules | [AGENTS.md](../../AGENTS.md) and [CLAUDE.md](../../CLAUDE.md) |
| Skill | [Shrimply worktree](../../.claude/skills/shrimply-worktree/SKILL.md) |
| Tool descriptions | [Worker and progress inputs](../../scripts/workflow/agent-inputs.json) |
| Historical context | [Baseline](baseline/), including the two skill snapshots and local instructions shared by all profiles |

The baseline uses the project at `43b4b3fc` plus the local instructions that were present at capture.
The system layer is an editable reconstruction. Historical provider prompts were unavailable.
There was no project CLAUDE.md at capture. Codex reads the supplied CLAUDE.md as text in the
decision and live runs. No Claude model was scored. No global instructions or worker installation
were changed. The new tool descriptions are available locally with `npm run workflow -- agent-inputs`.

## What changed the score

Scores below cover only the same 18 checkout, worker and transfer cases, repeated three times.
The other 12 cases passed every time before and after and serve as regression checks.

| Profile | Passed | What changed |
| --- | ---: | --- |
| [Baseline](results/baseline-final.json) | 36/54 | Original guidance and terse parameter descriptions |
| [Guidance](results/guidance-final.json) | 42/54 | Updated agent and project instructions plus the worktree skill |
| [Tools only](results/tools-final.json) | 51/54 | Added input limits and accepted values to tool descriptions |
| [Candidate](results/candidate-final.json) | 54/54 | Both changes together |

The six repeated misses were the grouped Next.js landing route, two invalid step plans,
two oversized progress headings and a misspelled escalation flag. File discovery is checked
against the actual Git index. Some recovery questions offer a fixed menu of actions.
The transfer cases are variations on the same problems, not a blind benchmark.

## Check real calls and discovery

From this directory, run `node live.cjs live-2` for 14 Codex sessions against a local read-only
tool server. Run `node discovery.cjs discovery-2` for a fresh pair of disposable checkouts.
The discovery run enables read-only shell access inside the exercise and leaves out the answers
and explicit tool descriptions. The baseline fixture needs the base Git commit above.

- [First tool calls](results/live-final.json) improved from 3/7 to 7/7. With one retry,
  the baseline recovered both headings and still failed both plans, finishing at 5/7.
  The server uses the installed hybrid step and risk validators with routing offline.
  The progress tool is a local reproduction of the observed length and line limits.
  It does not update anyone's actual progress UI.
- [Discovery](results/discovery-final.json) tested an additional date-filter task.
  The original plan had invalid IDs and a long heading. With the new project rules,
  Codex discovered the input reference in one command and produced a valid plan.
  This was one paired check.
- [Replay](results/replay.json) captured the expected errors for all 15 fixed operations.
  Twelve use local commands or project code. Three use the installed worker validators.
  Release tests use disposable Git repositories without remotes. The expected release
  rejections are safety checks and must continue to reject unsafe input.

Use `npm ci --ignore-scripts` in a fresh checkout and in its `web` folder for the full local checks.
This Mac used cached packages. The live server uses the MCP SDK from the locked Firebase CLI tree,
plus the local hybrid server under `~/.codex/tools/hybrid-antigravity-mcp/`. The replay deliberately
checks macOS zsh, system Python and a minimal PATH. Different hosts may lack them.
The recovery tests report skips for unavailable local runtimes. A missing validator or an error
that no longer occurs is marked unreproduced by the replay, never counted as success.

## Four fresh planning tasks

The [follow-up run](results/field-checked.json) used four new tasks after the guidance
and tool changes were frozen. Each task ran once per profile. A complete plan needed
a real tracked file path, two valid ordered step IDs, a matching risk flag and the
correct owner for the exact validation command. The original setup got 9 of 16 fields
right and produced no complete plan. The revised setup got 16 of 16 and produced four
complete plans. Both found every file. The largest gain came from fixing the step IDs.

Run `node field.cjs field-2` from this directory for eight read-only Codex sessions,
with at most four running together. Edit [field.json](field.json) for another task.
The exercise uses real tracked filenames with empty source stubs in temporary Git
repositories. It checks the expected worker inputs against the installed validators
before starting. The agent has to discover the project rules and helper locally.
The exercise does not start workers, run the proposed commands or change the app.
An incomplete run or any failed candidate plan causes a nonzero exit code.

## Where the cases came from

The local snapshot covers 133 prior T3 threads across the two available providers, 208
Shrimply Codex threads before this task, 303 Antigravity conversation databases and 193
hybrid run records. Sources overlap. No other machines were linked. Counts describe error
events, including retries and possible test traffic. They do not count distinct failed jobs.

| Repeated signal | Evidence and treatment |
| --- | --- |
| Shell expansion and missing executables | Codex had 57 unmatched patterns in 37 threads and four failed curl loops. The T3 scan found nine missing rg errors in eight threads. Local zsh and Git reproduce them. |
| Missing paths | Antigravity had eight linked-worktree Git path errors and seven guesses of the wrong pond test filename. Codex had 14 missing Expo config reads. The current checkout supplies the correct paths. |
| Dependencies and media | T3 showed 22 TypeScript load errors in 19 threads. Codex had seven missing Pillow imports, 11 sharp architecture errors and six missing video library events. The original x64 sharp binding failed under arm64. A clean web install loaded sharp and processed an image. The video case checks the next decision only. |
| Worker input | 38 hybrid runs rejected the first ID. Git branches tie 27 to Shrimply. Another 56 records rejected validation commands or scripts across the fleet. Some older checks now pass validation. Ten Codex routing calls rejected unrecognized flags. |
| Progress and browser state | 37 progress calls returned the same headings error. Only some had visibly oversized headings. The eval isolates that confirmed cause. Browser errors included 19 selector deadlines and 13 kernel resets. Browser recovery is simulated. |
| Scope and stale evidence | 17 scope errors across 15 Codex threads and 13 stale records. The workflow now names the mismatch while keeping all release checks. |
| Artifact and quota handling | 52 artifact writer errors across 48 Antigravity conversations. T3 returned 110 usage-limit or quota notices across 43 threads, including repeated notifications. The eval checks the choice of writer or recovery action. No quotas were induced. |

The [local census](results/history.json) contains counts only. To refresh it locally, use
`python3 mine.py` from this directory. To exclude this task from the Codex scan, add
`--codex-before 2026-12-27T08:34:22`. The script queries the local databases read-only,
uses error records and file attribution, and emits no raw transcripts or IDs. T3 was
scanned separately through the thread API using bounded activity text and deduplicated
positions. Raw histories are never model inputs. Review any new fixtures before sharing.
