# 0007 — stop and resume a chat beside rename and archive

Item 5 (the missing `stop`). Commit `7e0a439` on `freebuff/ava-parity` (on top
of 0006). Ledger row R-105. Patch: `0007-chats.patch` (+232 / −15 over 6
files).

## Outcome

A chat can be stopped with one appended line and an optional scrubbed reason;
its journal stays, it stays listed with a `stopped` marker, and rename/archive
still work. `resume` clears the stop. `/stop` and `/resume` answer in chat, the
CLI does the same, and `--check` validates every line.

## What changed

- `packages/avante-engine-sdk/src/chats.js`: kinds `stop` and `resume` in
  `memory/chats.jsonl`; `stopChat`, `resumeChat`, `chatCommand`; reason scrubbed
  with `redactText`; `stopped`/`stopReason` in `chatState`; `describeChat`
  marker.
- `scripts/ava-chat.mjs`: `--stop <chat> [--reason]`, `--resume <chat>`,
  `--check`, `/stop` and `/resume`.
- `scripts/test-ava-chats.mjs`: append-only, idempotent stop/resume,
  rename/archive independence, secret-scrubbed reason, CLI and `--check`.
- `docs/ava-handoff.md` updated; guards and test-parts wiring.

## Speed target

None. No speed target and no timing claim.

## Invariants and tests

1. The store is append-only: old lines are a byte prefix; a second stop or
   resume writes nothing; every line is a known event.
2. Stop never deletes a word; a stopped chat can be renamed, archived and
   restored, and stays marked stopped until resumed.
3. A token-shaped reason is redacted before it is stored.
4. `--check` fails on a line that is not JSON or has an unknown kind.

## What is next / decisions

Nothing required to use it: `node scripts/ava-chat.mjs --stop main --reason
"…"` then `--resume main`. Stopping a live turn on a surface means that surface
reads the latest `stopped` state before starting work; this piece owns the
store and the commands.
