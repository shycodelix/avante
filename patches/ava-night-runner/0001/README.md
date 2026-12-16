# ava-night-runner 0001 — R-121

Night runner extension: `/replay` on every chat surface, a Ctrl-C report path,
and a tool-level git push block on connected login lanes.

- Base: `d122a76a` (master after R-120).
- Feature commit: `c2ed49f3`.
- Apply: `git apply 0001/0001-ava-night-runner.patch` (10 files, +202 / −12).
- Ledger row: R-121. Roadmap entry: R-121.
- Licence: `erkamyaman/sleepytoken` (MIT, commit
  `ec811f540f3e930d8cbba40bd40b65f4f487ceff`) is a pattern absorb, recorded in
  `docs/ABSORB-LEDGER.md` and `registry/absorb-ledger.json` entry 51; no
  upstream files are vendored or copied.

## What it adds

- **`/replay`**: `parseNightCommand` and `applyNightCommand` accept `/replay`;
  `TELEGRAM_COMMANDS` and the desktop composer `SLASH_COMMANDS` list `/pin`,
  `/night`, `/report` and `/replay`. The Telegram bot answers all four from
  the night store and starts the worker for `/night`.
- **Ctrl-C report**: the night worker handles `SIGINT` and `SIGTERM`. If a
  night is running it rewrites that day's `REPORT.md` (keeping an existing
  report and adding one `Interrupted by …; Report saved. Nothing was pushed…`
  line, or writing a full report with `ended: interrupted (SIGINT)`), records
  an `end` event, removes the port file and exits.
- **Tool-level git push block**: the Claude Code login lane gets
  `--disallowedTools Bash(git push:*)`; every lane spawn gets
  `GIT_TERMINAL_PROMPT=0` and `GIT_ALLOW_PROTOCOL=file`, on top of
  `nightActionAllowed` and the remote-less local git repo.
- **Docs and credit**: `docs/ava-night-runner.md` documents the commands,
  Ctrl-C report and tool-level block; sleepytoken entry 51 is confirmed.

## Proof

- `node --test scripts/test-ava-night.mjs` — 25/25 (baseline R-103 was 21/21).
- `node --test scripts/test-ava-night.mjs scripts/test-ai-cli.mjs` — 73/73.
- `npm run typecheck` — 0.
- `npm run check:guards` — pass.
- `npm run embedded:build` then `embedded:check` — pass.
- Patch applies cleanly to base `d122a76a` (`git apply --check` 0).
- Dry run: `node scripts/ava-night.mjs run --dry-run --no-issues --now
  2026-12-15T15:45:00Z` prints the plan and writes nothing.

## Invariants proved

- Never pushes, deploys, publishes, sends, signs up or spends (R-103 property
  refusal test plus the new login-lane tool-level block test).
- Every task ends with a report, even on Ctrl-C (property test over existing
  and empty reports for `SIGINT`/`SIGTERM`).
- Usage limit writes `NOTES.md` and requeues, never loses the task (R-103).
- Redaction miss is impossible for claimed patterns, with counterexample
  property test (R-103).
- Three failures stop the task for the night; the runner stops at wake (R-103).
- `/pin`, `/night`, `/report` and `/replay` work from Telegram and the desktop
  composer lists.

## Limits

- No live Claude Code, Codex, Antigravity or local-model agent was launched in
  this environment; the worker signal path and lane flags are tested by unit
  and property tests.
- No speed target and no speed claim. This pass adds commands and safety, not
  a faster night.
