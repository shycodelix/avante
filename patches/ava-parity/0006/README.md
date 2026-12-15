# 0006 — watchers: app event and days of silence

Item 4 (the two missing wakes). Commit `f22c2f6` on `freebuff/ava-parity` (on
top of 0005). Ledger row R-104. Patch: `0006-watchers.patch` (+352 / −25 over
7 files).

## Outcome

Besides an order/turn ending, a Manila schedule and a capped background
command, a watcher can now wake Ava on a connected-app event (`app:event`,
wildcards allowed, once per event id) and after N days of silence from the last
thread turn in Manila. Each wake carries the watcher's pre-written prompt and
one `What fired:` line. The heartbeat reads `memory/app-events.jsonl` and the
newest `memory/threads/*.jsonl` on every beat, so both wakes happen with no
hand on it.

## What changed

- `packages/avante-engine-sdk/src/watchers.js`: kinds `app` and `silence`,
  `appEventWatches`, `silenceWatches`, `lastTurnAt`, spec validation in
  `renderWatcher`, `wakeText` branches, event keys.
- `scripts/heartbeat.mjs`: `fireWatches` reads queued app events and the newest
  thread journal, deduplicates wakes by id+slot, names app/silence in the fire
  detail.
- `scripts/ava-watch.mjs`: `--add-app`, `--add-silence`, `--app-event`, and
  `--due --last-activity/--thread`.
- `scripts/test-ava-watchers.mjs`: per-event-id once, wildcard, stopped never
  wakes, one silence wake per stretch, new stretch after new activity, heartbeat
  queued event and thread read, CLI.
- `docs/ava-watchers.md` updated; guards and test-parts wiring.

## Speed target

None. No speed target and no timing claim.

## Invariants and tests

1. An app event wakes matching live watchers once per event id; a second beat
   and a replay of `memory/app-events.jsonl` do not wake twice; a stopped
   watcher never wakes.
2. A silence watcher wakes once per silent stretch after its whole days in
   Manila; the slot carries the last active Manila day and the days, so a quiet
   period is one wake and new activity allows a later stretch.
3. Every wake carries the prompt written in advance plus `What fired:`, and
   `checkWatches` stays clean.
4. The heartbeat reads the queued events and newest thread with no hand on it.

## What is next / decisions

Nothing required to use it: `ava-watch.mjs --add-app gmail:new-mail --prompt
"…"` or `--add-silence 3 --prompt "…"`. A producer (an app webhook or a
surface) adds one JSON line per event to `memory/app-events.jsonl`, or calls
`ava-watch.mjs --app-event`. `NO_REPLY` remains the only silence.
