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
{"kind":"snooze","id":"w-000002","until":1798248000000,"day":"2026-12-26"}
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
  Asia/Manila. Two beats in one minute are one wake. `addWatcher()` returns
  `next`, the next Manila instant the cron names, and `--add-schedule` prints
  it in Manila time; `nextWatchFire()` answers the same question for a stored
  watcher. Before any append `addWatcher()` checks the schedule with the shared
  `cronValid()`: a wrong field count (`0 9 * *`) or a field that names no real
  value (`99 99 99 99 99`, `0 24 * * *`) throws `watchers: a schedule is five
  cron fields` or `watchers: a schedule must name a real minute`;
  `--add-schedule` prints `ava-watch: …` and exits 1, and the journal stays
  byte for byte unchanged with no file created. Valid lines such as
  `*/15 * * * *`, `0 9 * * 1-5` and `0 9 1,15 * *` still save; standard month
  names `JAN` to `DEC`, weekday names `SUN` to `SAT` (any letter case) and
  weekday `7` as Sunday are accepted in single values, lists, ranges and
  steps; unknown names and out-of-range numbers stay refused.
- **command** — `spec` is a shell command. The beat starts it, waits, and records
  the exit code and the tail. It is killed at five minutes and recorded as exit
  code 124, so a wake is never half-written: the same process that starts the
  command writes its result.
- **schedule next fire** — `addWatcher()` returns `next` as a Manila instant and
  `--add-schedule` prints `next <date time> Manila`; a repeating watcher says
  when it will fire next, and a one-shot or app watcher prints no false time.

## Job and app event wakes

- **job** — `spec` is a running job's id. `finishedWatches()` wakes it with a
  state: `finished`, `failed`, `stopped` (exit code 124) or `asking` (an
  explicit `status: "asking"` or a `Question:` line in the tail). The wake text
  names the job, its state, the exit code and any question; a question never
  hides behind a generic "finished".
- **app** — `spec` is `<app>:<event>`: `gmail:new-email`,
  `googlecalendar:new-event`, `slack:new-message`, `github:new-issue`,
  `github:new-commit` (also `new-pull`, `new-run`). `*` is a wildcard on either
  side. A `filters` object narrows it by fields the event carries, e.g.
  `{"from":"billing@example.com","label":"inbox"}`; a missing field never
  matches. The wake key is `app:<app>:<event>:<id>`, so the same event id twice
  is one wake and a new id is a new wake.

## Pausing, resuming, retuning and snoozing a watcher

A watcher line is never rewritten. `pauseWatcher`, `resumeWatcher`,
`snoozeWatcher` and `tuneWatcher` append one line each (`pause`, `resume`,
`snooze`, `tune`); `tune` may change `prompt`, `filters`, `label` or `once`.
A paused watcher is still listed, still readable and never fires until resumed;
a stopped watcher cannot be resumed. The CLI has `--pause <id>`, `--resume
<id>`, `--snooze <id> [--until "in 2 hours"]`, `--tune <id> [--filters
'{"from":"…"}'] [--prompt "…"] [--label "<text>"] [--once [true|false]]`,
`--add-app`, `--add-job` and `--app-event
<app:event> [--id <id>] [--fields '{"from":"…"}']`. Every append is checked by
`checkWatches`: an orphan pause/resume/snooze/tune, a bad filter shape, a fire
after stop and a duplicate slot all fail `--check`. `--tune <id> --label "<text>"`
appends a label patch and `--label ""` clears it; `--once false` turns a one-shot
watcher back into a repeating one, while bare `--once` and `--once true` keep the
one-shot meaning. The watcher line itself is never rewritten. Wake selectors use
the folded state: the latest tune prompt, label, filters and once apply to
actual schedule, order, job, command and app wakes. A schedule tuned to `once`
catches up at most one eligible slot and writes one fire and one stop; a watcher
tuned back to repeating stays live after a fire.

A snooze takes a Manila time or relative duration (the same parser as
reminders, so `--until "in 2 hours"`, `15:00` or `tomorrow 9am` all work) and
must end in the future. While `now < until`, no wake path fires: schedule,
order, job, command and app watchers are all silent. `nextWatchFire()` points at
the first schedule slot at or after `until`, and schedule slots before `until`
are skipped rather than caught up when the snooze ends. Event wakes that arrive
during the snooze are not queued; a new event after `until` wakes normally.
Missing, stopped and paused watchers are refused without changing the journal;
the latest snooze line wins. `describeWatcher()` and `--list` show
`snoozed until … Manila`; `--run` does not start paused or snoozed commands.

## The next fire of one watcher

`ava-watch --next <id> [--now <ISO time>]` prints the next fire for one
watcher in Manila time, or `none` when the watcher is not a live schedule or
its snooze or pause holds it. It is the same answer `--list` shows beside a
schedule watcher and the same `nextWatchFire()` used by the due pass; it reads
the journal and never writes it. A missing id exits 2 with the usage line.

## Filtering the watcher list

`--list` shows every watcher in saved order. Add `--status active`, `--status
paused`, `--status snoozed` or `--status stopped`, and/or `--kind order|schedule|
command|app|job`, to show only matching watchers. When a filter is used, one
summary line says how many watchers matched out of the total, for example `4 of
7 watcher(s) match status active.` The status precedence is stopped, then
paused, then snoozed (until its Manila time passes), then active. Plain and
filtered `--list` show the last fire when a watcher has one, and never write
the journal. An unknown or missing filter value exits 2 and changes nothing.

## Last fire in the watcher list

`watcherState()` keeps `lastFire` on each watcher: the latest `fire` line's
`day`, `slot` and `detail`, or `null` when it has never fired. `describeWatcher()`
and `--list` show `last <day> — <detail>` before the prompt, cut to one short
line. The full `fired` slot list and the stored fire lines are unchanged; a
watcher with no fire has no last segment.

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
node scripts/ava-watch.mjs --list [--status active|paused|snoozed|stopped] [--kind order|schedule|command|app|job]
node scripts/ava-watch.mjs --stop w-000001
node scripts/ava-watch.mjs --snooze w-000001 --until "in 2 hours"
node scripts/ava-watch.mjs --tune w-000001 --label "tests" --once false
node scripts/ava-watch.mjs --due --now 2026-12-14T09:00:30+08:00
node scripts/ava-watch.mjs --finished 101 0 "the tail of the run"
node scripts/ava-watch.mjs --run
node scripts/ava-watch.mjs --check
node scripts/ava-watch.mjs --help
```

`--help` and `-h` print usage, every command and examples, then exit 0. They
read and write no journal and create no file when the journal is missing.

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
