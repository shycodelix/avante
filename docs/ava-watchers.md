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

## The five wakes

- **order** — `spec` is an order id. The wake fires the moment the order ends,
  through `finishOrder()` and `node scripts/bot-order.mjs --finish <id> <exit>`,
  not on the next beat. The wake carries the order's last reply.
- **schedule** — `spec` is the same five-field cron the jobs use, read in
  Asia/Manila. Two beats in one minute are one wake.
- **command** — `spec` is a shell command. The beat starts it, waits, and records
  the exit code and the tail. It is killed at five minutes and recorded as exit
  code 124, so a wake is never half-written: the same process that starts the
  command writes its result.
- **app** — `spec` is `app:event` (for example `gmail:new-mail`,
  `github:push`, `slack:mention`, `calendar:event`; `*` matches any app or
  event on one side). `appEventWatches()` wakes every live matching watcher once
  per event id. The event arrives through `ava-watch.mjs --app-event <app>
  <event> <id> [detail]`, through `fireWatches({ appEvent })`, or queued as one
  JSON line in `memory/app-events.jsonl` (`{app, event, id, detail, at}`) which
  the heartbeat reads on every beat; a fired event is skipped by its slot, so
  replaying the file is harmless.
- **silence** — `spec` is whole days. `silenceWatches()` wakes when the newest
  thread journal's last turn is at least that many days old, one wake per
  silent stretch: the slot carries the last active Manila day and the watcher's
  days, so a second beat is quiet, and new activity followed by another
  silence can wake again. The wake says how many quiet days and since which
  Manila day. The heartbeat computes the last turn from the newest
  `memory/threads/*.jsonl`; `ava-watch.mjs --due --last-activity <instant>` (or
  `--thread <file>`) does the same by hand.

Every wake carries the watcher's `prompt` written in advance, then one
`What fired:` line — app event, silence, order ending, command exit, or Manila
schedule slot.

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
node scripts/ava-watch.mjs --add-app "gmail:new-mail" --prompt "say who wrote"
node scripts/ava-watch.mjs --add-silence 3 --prompt "check in on Andy"
node scripts/ava-watch.mjs --list
node scripts/ava-watch.mjs --stop w-000001
node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
node scripts/ava-watch.mjs --due --last-activity 2026-12-14T09:00:00+08:00
node scripts/ava-watch.mjs --finished 101 0 "the tail of the run"
node scripts/ava-watch.mjs --app-event gmail new-mail m-7 "From: Ana"
node scripts/ava-watch.mjs --run
node scripts/ava-watch.mjs --check
```

`scripts/test-ava-watchers.mjs` proves the app and silence wakes: one fire per
event id, wildcard match, a stopped watcher never wakes, one silence wake per
stretch after its days in Manila, a new stretch after new activity, and the
heartbeat reading `memory/app-events.jsonl` and the newest thread with no hand
on it.

`--due` and `--finished` print one JSON line per wake, with the wake text, and
write the fire in the same run. `--check` fails when a line is malformed, when a
fire names a watcher with no line, when a fire comes after its stop, or when the
same slot is fired twice.

## Rule 4 — what the code promises, and where it stops

Six invariants the watcher code implies, each a test in
`scripts/test-ava-autonomy.mjs` (section 11):

1. **A watcher line is never rewritten.** After `--stop`, `stopped` on disk is
   still `false`: the file is the watcher line, byte for byte, plus one `stop`
   line. A second stop writes nothing.
2. **One fire per slot.** Five `--due` calls in the same Manila minute, and two
   beats in that minute, give one fire line and one wake.
3. **A `once` watcher never fires twice.** It writes its own `stop` line after
   the first fire; a minute later, and a day later, `--due` finds nothing.
4. **A capped command still writes one fire.** A run that hits the cap exits 124
   and the wake is written once, with `cmd:124:<hash>` as its key, so a second
   beat does not wake it again. (The test uses a 300 ms cap, not five minutes:
   the same path, without a five-minute test.)
5. **`--check` fails on an orphan.** A fire whose watcher line is missing is
   named with its line number, and the CLI exits 1.
6. **`NO_REPLY` writes the fire and sends nothing**; any other reply sends and
   writes it too. Only the exact word is silence: `NO_REPLY — the deploy is still
   running` is a reply.

### The real limits

- **The cap kills the command, not its children.** A command that forks and
  exits — `sleep 30 & echo started` — is recorded with its own exit code and
  returns at the cap, but the forked `sleep` keeps running with nobody reading
  its output. A watcher command should be one foreground process.
- **Two writers at the same instant are last-write-wins.** The file is read, one
  line is added and the whole text is written back, so two processes appending
  in the same millisecond can lose one line. The heartbeat's `concurrency: 1`
  in `ava.yml` is the guard; `--check` shows a lost fire as a fire that is not
  there, never as a broken file.
- **A fire is keyed by the result, so a command with the same exit code and the
  same tail twice in one beat is one wake.** That is deliberate: the same result
  is not news.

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
