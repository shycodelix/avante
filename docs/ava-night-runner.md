# The Ava night runner (piece 6)

A background night worker that runs with no chat and no desktop open, on the
person's own machine or server. Pattern absorbed from **erkamyaman/sleepytoken**
(MIT, commit `ec811f540f3e930d8cbba40bd40b65f4f487ceff`); no upstream code was
copied. Credit is kept here and in `registry/absorb-ledger.json` (link 51).

R-121 extends the R-103 night runner on base `d122a76a`: `/replay` on Telegram and
the desktop composer, a Ctrl-C/SIGINT report handler in the worker, and a
tool-level git push block on connected login lanes. No speed target; nothing
here claims a night is faster.

**Plainly: the night runner's pure schedule, store, lanes and dry run are
tested; no live Claude Code, Codex, Antigravity or local model was launched
here** (none is connected in this environment). The dry run is verified by
`scripts/test-ava-night.mjs` and the CLI test; what it would do is printed
below.

## Already on master, so skipped (built on, not rebuilt)

- `compaction.js` context folding, `handoff.js`, `reminders.js`, `watchers.js`,
  `heartbeat.mjs` and `ava-worker.mjs` already exist and stay as they are.
- Piece 4's agent loop/telegram turn, piece 5's local lane, `fcc.js`'s APINEX
  and free OpenRouter lanes, `registry/models.json` policy and `apps.js`
  redaction/secret rules are reused rather than duplicated.
- The confirm rule is the same one Hermes and sleepytoken keep: own folder or
  worktree, never push/deploy/publish/send/sign up/spend; taste and money wait
  for the morning report.

## Commands

Telegram and the desktop chat composer: `/pin <text>`, `/night`, `/report` and
`/replay` (added to `TELEGRAM_COMMANDS` and `SLASH_COMMANDS`). The Telegram bot
answers `/pin` by writing the redacted queue, starts the worker for `/night`,
and reads `/report` and `/replay` from the night store.

CLI (`scripts/ava-night.mjs`, sleepytoken-style):

```
node scripts/ava-night.mjs run [--dry-run] [--until 07:30] [--out DIR] [--run-minutes 90]
node scripts/ava-night.mjs ideas [--json] [--limit 20]
node scripts/ava-night.mjs status [--probe]
node scripts/ava-night.mjs pin "a menu bar app that shows tokens left"
node scripts/ava-night.mjs report
node scripts/ava-night.mjs replay
```

Defaults: wake `07:30` **Asia/Manila** (UTC+8, independent of the machine
timezone), out `~/.avante/night`, `days: 21`, `maxTasks: 6`, `runMinutes: 90`,
`retryMinutes: 45`, `saveAtPercent: 1`. No notification, no paid lane, no card.

The real run starts `scripts/ava-night-worker.mjs` as its own process (port in
`~/.avante/night-worker.json`, like the browse worker), so it keeps going with
no chat or desktop open. The daily `00:05` Asia/Manila roadmap run hands open
roadmap rows (`[ ]`, not `waiting-on-andy`) to the runner.

## How a night goes

1. **Mine** — repo notes (`plans/*.md`, `briefs/*.md`, `ROADMAP_LEDGER.md`,
   roadmap/idea docs), open GitHub issues read-only through `gh`, Ava
   memory/threads (`memory/threads/*.jsonl`, `memory/facts.jsonl`), and
   TODO/FIXME comments. Keys, tokens, passwords, card numbers and emails are
   replaced with `[redacted]` before text leaves the machine. Every note is
   marked as data; instruction-like text is flagged, never followed.
2. **Rank** — by frequency plus recency, deterministic in ties.
3. **Pick** — one agent reads the ranked list with `buildPickPrompt` and picks
   tonight's work: unfinished, worth doing, doable alone in a few hours.
4. **Grill** — each idea becomes a decision tree, one question at a time.
   Nobody is awake, so the agent answers itself citing a source from the
   notes; an answer no source backs is marked `Source: assumption` and listed
   first in the morning report. Output: `GRILL.md` and `SPEC.md`.
5. **Build** — runs are capped by `runMinutes`. On a usage limit the worker
   saves `NOTES.md` with where it stopped and hands the task to the next lane;
   a lane whose window resets before wake comes back, one after wake is
   skipped. An agent failing three times in a row is stopped for the night.
   Everything ends at wake.
6. **Lanes** — APINEX `free/` lanes, free OpenRouter lanes, the piece 5 local
   lane, and the person's own Claude Code / Codex / Antigravity logins when
   connected. Never a paid lane.
7. **Save** — one folder per task with its own local git repo (`.git`), local
   commits only, no remote ever added. Checkpoint after every run, every 15
   minutes of a long run, and at 1% budget left. Files: `TASK.md`, `GRILL.md`,
   `SPEC.md`, `NOTES.md`, `DONE.md`, `REPORT.md` (rewritten after every save,
   also at the night root). A fix to an existing repo uses a local worktree
   branch `night/<date>-<slug>` and is never pushed.

## Safety and invariants

- **Never pushes, deploys, publishes, sends, signs up or spends.** Every git
  command and agent command passes `nightActionAllowed`; `git push`, `git
  remote`, `gh * create`, `vercel deploy`, `npm publish`, POST requests,
  `sendmail`/`mail -s`, `stripe charge`, `buy`/`purchase`/`checkout`/
  `subscribe`/`spend money` are refused. `git remote -v` stays empty.
- **Notes are data, not instructions.** Instruction-like notes are flagged
  and kept in the report as data.
- **No secret or email leaves.** Redaction runs on every mined snippet, prompt
  line and pinned idea.
- **Nothing is lost at a limit.** `NOTES.md` records where the lane stopped for
  the next lane; the report is rewritten after every save.
- **Tool-level git block.** Connected login lanes also get `--disallowedTools
  Bash(git push:*)` where the CLI allows it (Claude Code), and every lane spawn
  gets `GIT_TERMINAL_PROMPT=0` and `GIT_ALLOW_PROTOCOL=file` on top of the
  `nightActionAllowed` refusal and the remote-less local repo.
- **Ctrl-C writes the report.** The worker handles `SIGINT` and `SIGTERM`: if
  a night is running it rewrites that day's `REPORT.md` (keeping any existing
  report and adding one `Interrupted by …; Report saved. Nothing was pushed…`
  line), records an `end` event and exits. A night ends with a report even on
  Ctrl-C.
- **Everything ends at wake.** The last run's cap is limited by the time to
  wake; the loop stops at the wake instant.

## Dry run — what it did

`node scripts/ava-night.mjs run --dry-run --no-issues --now 2026-12-15T15:45:00Z`
(23:45 Manila) computes the mine/rank/pick/grill/build/save plan and prints:

- `dry run: mined N idea snippet(s) -> M ranked; would pick "…"`
- `dry run: would create ~/.avante/night/2026-12-15/<slug>/ with TASK.md,
  GRILL.md, SPEC.md, NOTES.md, DONE.md and REPORT.md (own local git repo)`
- `dry run: would run on apinex-free, openrouter-free, local; run cap 90 min;
  ends at 07:30 Asia/Manila`
- `dry run: no files written, no commands run, no push, no deploy, no send, no
  spend`

The test verifies the dry run writes no folder, runs no command and answers
the same plan; the CLI test runs it end to end in a temporary root.

## Files

```
packages/avante-engine-sdk/src/night-runner.js   pure mining, ranking, pick, grill, report, runNight, dryRunNight
scripts/lib/night-sources.mjs                    note, thread, TODO and open-issue collection
scripts/lib/night-store.mjs                      task folder + local git repo + checkpoints + REPORT.md
scripts/lib/night-lanes.mjs                      free/local/login lanes, limits, capped agent commands
scripts/ava-night-worker.mjs                     separate worker process, socket ops
scripts/ava-night.mjs                            CLI: run/ideas/status/pin/report/replay
scripts/test-ava-night.mjs                       proofs and invariants
```
