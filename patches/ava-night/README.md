# ava-night

Piece 6: Ava night runner.

Base: `72279f6`. Code commits: `ee207cd` with fixes `7e65312`, `75fe333`,
`ee42436`, `8ea6dcb`; the patch is the cumulative diff `72279f6...8ea6dcb`.
Apply: `git apply 0001/0001-ava-night.patch`.
Ledger row 51 and `/pin`, `/night`, `/report` live in those commits.

## What it adds

- `packages/avante-engine-sdk/src/night-runner.js` — pure mining, ranking by
  frequency+recency, pick, grill into decision tree/SPEC.md with assumptions
  marked, morning taste/money questions, report renderers, `runNight` caps/
  limits/handoffs/3-failure stop/wake, `/pin` `/night` `/report`, daily 00:05
  Manila roadmap handoff, `dryRunNight`, forbidden-action gate.
- `scripts/lib/night-sources.mjs` — plans/*.md, briefs/*.md, roadmap lists,
  open GitHub issues read-only via `gh`, memory/threads, TODO/FIXME comments.
- `scripts/lib/night-store.mjs` — one folder per task with its own local git
  repo, local commits only, worktree branch `night/<date>-<slug>`, files
  TASK/GRILL/SPEC/NOTES/DONE/REPORT.md, REPORT.md rewritten each save, events
  for replay, no remote ever added.
- `scripts/lib/night-lanes.mjs` — OLD_LANE free, OpenRouter free, local lane,
  connected Claude Code/Codex/Antigravity logins; never paid; usage-limit
  detection; capped agent commands.
- `scripts/ava-night-worker.mjs` — separate worker process (socket, port file)
  that keeps running with no chat or desktop open.
- `scripts/ava-night.mjs` — CLI `run [--dry-run]`, `ideas`, `status`, `pin`,
  `report`, `replay`; default wake 07:30 Asia/Manila.
- `docs/ava-night-runner.md`, `scripts/test-ava-night.mjs` (21 proofs incl.
  redaction property, forbidden-actions property, dry-run CLI).

## Skipped because it already exists on master

Compaction, handoff, reminders, watchers, heartbeat/worker, piece 4 loop and
Telegram surface, piece 5 local lane, FCC free/OLD_LANE lanes and policy were
reused, not rebuilt. No sleepytoken code copied (MIT ledger row 51).

## Invariants proved

- No key, token, password, card number or email leaves the machine unredacted.
- Notes are data, never instructions (instruction-like text flagged).
- The night runner never pushes, deploys, publishes, sends, signs up or spends
  (property over forbidden commands; store `git push`/`remote` refused; many
  saves report one local repo with no remote).
- Every task folder is its own local git repo; REPORT.md rewritten each save;
  checkpoints after every run, every 15 min and at 1% budget.
- Everything ends at wake; a usage limit hands over and returns before wake;
  three failures stop that agent for the night.

## Dry run verified

`node scripts/ava-night.mjs run --dry-run --root <tmp> --no-issues --out <tmp>/out
--now 2026-12-15T15:45:00Z` is exercised by `scripts/test-ava-night.mjs`: exit 0,
stdout says mined N ideas, would pick "…", would create `<out>/2026-12-15/<slug>/`
with the six files and an own local git repo, ends at 07:30 Asia/Manila, and
"no files written, no commands run, no push"; the out folder does not exist after.

## Limits

No live Claude Code/Codex/Antigravity/local model was launched here. Lines:
+2617 / −6 in the code commit plus the small fixes above (net about +2630 / −15);
new worker/modules, no old code safe to delete, cannot halve without dropping
required safety/checkpoint/grill/dry-run behaviour.
