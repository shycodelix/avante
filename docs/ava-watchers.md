# Watchers: a wake that comes from nothing

Buffy could be woken by nothing at all. Ava can now too.

## The file

`memory/watchers.jsonl`, append-only, the same shape as reminders:

```json
{"kind":"order","id":"w-000001","label":"tell me when the deploy lands","prompt":"report the order's last reply","spec":"101","once":false,"created":"2026-12-14T09:00:00+08:00","stopped":false}
{"kind":"schedule","id":"w-000002","label":"morning look","prompt":"say what moved","spec":"0 8 * * *","once":false,"created":"…","stopped":false}
{"kind":"command","id":"w-000003","label":"tests","prompt":"report a red test","spec":"npm test","once":false,"created":"…","stopped":false}
{"kind":"fire","id":"w-000001","slot":"order:101","detail":"exit 0","day":"2026-12-14"}
{"kind":"stop","id":"w-000001","day":"2026-12-14"}
```

- A watcher line is **never rewritten**, so `stopped` on disk stays `false`. The
  `stop` line is what ended it, and a `once` watcher writes that line itself
  after its first fire.
- A fire is keyed by what woke it: the order id, the exit code plus a short hash
  of the tail, or the Manila minute of a schedule. The same key written twice is
  nothing.

## The three wakes

- **order** — `spec` is an order id. The wake fires the moment the order ends,
  through `finishOrder()` and `node scripts/bot-order.mjs --finish <id> <exit>`,
  not on the next beat. The wake carries the order's last reply.
- **schedule** — `spec` is the same five-field cron the jobs use, read in
  Asia/Manila. Two beats in one minute are one wake.
- **command** — `spec` is a shell command. The beat starts it, waits, and records
  the exit code and the tail. It is killed at five minutes and recorded as exit
  code 124, so a wake is never half-written: the same process that starts the
  command writes its result.

## What a woken run gets

`wakeText()` builds a real turn: the watcher's `prompt`, then what fired, then
the convention. A run that replies exactly `NO_REPLY` sends nothing; any other
reply is sent. `shouldSpeak()` is that rule, and `fireWatches()` writes the fire
whether or not the run speaks, so a quiet wake is not asked again.

The tail is the last 40 lines, cut to 2 000 characters from the front: the newest
words are kept, and a cut never splits a surrogate pair.

## The CLI

```
node scripts/ava-watch.mjs --add-order 101 --prompt "say what the order did"
node scripts/ava-watch.mjs --add-schedule "0 8 * * *" --prompt "say what moved" --once
node scripts/ava-watch.mjs --add-command "npm test" --prompt "report a red test"
node scripts/ava-watch.mjs --list
node scripts/ava-watch.mjs --stop w-000001
node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
node scripts/ava-watch.mjs --finished 101 0 "the tail of the run"
node scripts/ava-watch.mjs --run
node scripts/ava-watch.mjs --check
```

`--due` and `--finished` print one JSON line per wake, with the wake text, and
write the fire in the same run. `--check` fails when a line is malformed, when a
fire names a watcher with no line, when a fire comes after its stop, or when the
same slot is fired twice.

## The heartbeat

`heartbeat.mjs plan` runs the reminder pass, then the watcher pass, on every
`*/30` beat. The engine has no model in the beat, so the default decider says
`NO_REPLY` and the beat stays quiet; the site passes its own decider to
`fireWatches()` and gets a real turn.

## Numbers

At 10 000 watchers:

- `--due`: **39.390 ms**, against **18.046 ms** for "parse every line and filter"
  — **0.5×, slower**. The plain filter does not answer the question: it never
  reads a cron line. Computing the due slot is the work.
- `--finished`: **9.372 ms**, against **13.709 ms** — 1.5×.
- One beat pass: **42.3 ms** added by 10 000 watchers on disk.
- A cron match is a set lookup now: 100 000 matches in 89 ms, and a next-slot
  search skips whole hours and days a line does not name.

The 100× rule is not met.
