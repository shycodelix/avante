# Reminders that fire on his clock

"Remind me at 3pm to call mum" becomes one wake at that minute in Asia/Manila,
and one text.

## The file

`memory/reminders.jsonl`, append-only. One line per thing that happened:

```json
{"kind":"remind","id":"r-000001","chat":"main","text":"call mum","when":"2026-12-14T15:00:00+08:00","repeat":"none","created":"2026-12-14T09:00:00+08:00","fired":[]}
{"kind":"fire","id":"r-000001","slot":"2026-12-14T15:00+08:00","day":"2026-12-14"}
{"kind":"cancel","id":"r-000001","day":"2026-12-14"}
{"kind":"snooze","id":"r-000001","until":1798249200000,"day":"2026-12-14"}
{"kind":"edit","id":"r-000001","text":"call dad","when":"2026-12-14T16:00:00+08:00","day":"2026-12-14"}
```

- A reminder line is **never rewritten**, so `fired` on disk stays `[]`. What was
  sent is the `fire` lines below it. The slot key is the reminder id plus the
  slot's Manila minute, so a heartbeat that runs twice in one minute sends one
  text and writes one line.
- A cancel is a line too: the file keeps what was asked and what was stopped.
- A snooze is a line too: the file keeps the reminder and the snooze end. The
  latest snooze line wins.
- An edit is a line too: the file keeps the original reminder and previous
  edits. The latest value of each edited field wins; fields not named in an
  edit stay as they were.
- `repeat` is `none` or the same five-field cron the jobs use, matched against
  the Manila wall clock. A repeat must have five fields and every field must
  name at least one real value: a wrong field count (`0 9 * *`), an impossible
  minute (`99 9 * * *`), hour (`0 24 * * *`), day (`0 9 32 1 *`) or month
  (`0 9 1 13 *`) is refused with `reminders: a repeat is five cron fields` or
  `reminders: a repeat must name a real minute`. Month names `JAN` to `DEC`
  and weekday names `SUN` to `SAT` (any letter case) work in single values,
  lists, ranges and steps, and weekday `7` means Sunday. Unknown names and
  out-of-range numbers stay refused. The journal stays byte for
  byte unchanged and no journal file is created; `--add` and `--edit` print
  `ava-remind: …` and exit 1, and Telegram `/remind every …` and
  `/remind edit … repeat …` reply with the same error and no change.

## Manila, always

Every time is read and compared as Asia/Manila (UTC+8, no daylight saving), not
as the machine's zone. `2026-12-14 15:00` is 15:00 Manila on any machine, and the
same input gives the same next fire under `TZ=UTC`, `TZ=America/New_York` and
`TZ=Asia/Manila`; a test starts a child process under each to prove it.

## The CLI

```
node scripts/ava-remind.mjs --add "2026-12-14 15:00" "call mum"
node scripts/ava-remind.mjs --add "8:00pm" "standup"
node scripts/ava-remind.mjs --add "in 2h" "check the oven"
node scripts/ava-remind.mjs --add "tomorrow 9am" "water plants"
node scripts/ava-remind.mjs --add "next friday 8:00pm" "call mum"
node scripts/ava-remind.mjs --add "Dec 31 9am" "call mum"
node scripts/ava-remind.mjs --add "31 Dec 09:30" "call mum"
node scripts/ava-remind.mjs --add "every 0 9 * * *" "check the repos"
node scripts/ava-remind.mjs --due --now 2026-12-14T15:00:30+08:00
node scripts/ava-remind.mjs --list
node scripts/ava-remind.mjs --list --status snoozed
node scripts/ava-remind.mjs --cancel r-000001
node scripts/ava-remind.mjs --snooze r-000001 --until "in 10 minutes"
node scripts/ava-remind.mjs --edit r-000001 --text "call dad" --at "15:30"
node scripts/ava-remind.mjs --edit r-000001 --chat work
node scripts/ava-remind.mjs --check
node scripts/ava-remind.mjs --help
node scripts/ava-remind.mjs "/remind 8:00pm standup"     the Telegram text
```

`--help` and `-h` print usage, every command and examples, then exit 0. They
read and write no journal and create no file when the journal is missing.

Choose one primary operation (`--add`, `--due`, `--list`, `--cancel`,
`--snooze`, `--edit`, `--next` or `--check`) or one positional reminder
command. Conflicting, repeated or negated primary operations, and explicit
values on standalone boolean switches, exit 2 with usage text before the
journal is accessed. No action receipt is emitted. A standalone `--` ends
option parsing; later tokens are positional (including help-like words), not
new operations. This does not change the existing `--add` time/text collector:
keep those arguments before the terminator; trailing words are not appended.
Use one quoted text argument for reminder text containing flag-like words.
Quoted command text and ordinary option values are unchanged.

`--due` prints one JSON line per due reminder and marks the slot fired in the
same run. `--check` reads the journal and fails when a line is malformed or a
slot is fired twice. `--list` says the next slot in Manila time.

`--list --status active|snoozed|done|cancelled` shows one lifecycle state; the
last line reads `N of M reminder(s) match status …`. A reminder is `cancelled`
first, then `snoozed` while its snooze end is in the future, then `active` while
it has a next slot, else `done`. A blank or missing status keeps the plain list
unchanged; an unknown or missing status value exits 2 and leaves the journal
byte for byte unchanged. Telegram `/reminders` takes the same optional status,
for example `/reminders snoozed`, and answers an unknown status without
changing the journal.

CLI flags are parsed by the whole MIT `mri` part in `vendor/mri` through
`packages/avante-engine-sdk/src/mri.js`; the adapter keeps string value flags and
free Telegram arguments in the same shape as the old local parser.

Relative durations such as `in 2 hours`, `after 30 minutes`, `2h 30m` and
`in 1 day 2 hours` mean Manila now plus that duration. They use the whole MIT
`parse-duration` part in `vendor/parse-duration`; a duration must be positive
and name a known unit, so `in 0 minutes`, `in -2h` and unknown units are refused
without changing the journal. Explicit dates, clock times and their impossible
date checks keep their existing behavior.

Named Manila days work without a date: `tomorrow`, `tomorrow 9am` and
`tomorrow 15:00` mean the next Manila day (09:00 when no clock is given).
`friday 9am`, `next friday 8:00pm`, `fri 8:30pm` and a bare `monday` mean the
next matching Manila weekday and clock strictly after now; a day name without
a clock defaults to 09:00 Manila. A bad day phrase such as `tomorrow 25:00` is
refused and does not change the journal.

Month-name dates work in both orders, with three-letter or full English month
names in any case: `Dec 31 9am`, `31 Dec 09:30`, `december 31 2026 9am` and
`31 Dec` mean that Manila wall clock. Without a clock they use 09:00 Manila.
Without a year they use the current Manila year when that instant is still
after now, otherwise the next year. An impossible date such as `Feb 30 9am` or
`Apr 31 9am` is refused and does not change the journal. Explicit dates, clock
times, relative durations and numeric impossible-date checks keep their
behavior and their journal record shape.

A reminder may carry a `prompt` written when it was set (`--prompt "…"`). The
reminder record keeps both: the short `text` a person reads and the `prompt`
Ava is woken with. `reminderWakeText()` returns the prompt first, then the
reminder and its Manila time; a reminder without a prompt keeps the plain
`Reminder: …` line. Every `--add` answer includes the next fire in Manila time
(`r-000001 set: …; next 2026-12-16 15:00 Manila`), and `addReminder()` returns
`next` as a Manila instant so a caller never has to guess. For a repeating
cron line the next fire is the next Manila cron slot after `now`, strictly in
the future.

## Snoozing a reminder

`ava-remind --snooze <id> --until "<time>"` and Telegram `/remind snooze <id>
<time>` add one `snooze` line without rewriting the reminder. The time accepts
the same Manila forms as `--add`, including relative durations such as
`in 10 minutes` and `in 2 hours`. The end must be in the future; a missing,
cancelled or already-fired reminder, including a one-off that fired at its
snooze end, and a bad or past time leave the journal byte for byte unchanged. The CLI exits 0 on a snooze or no-change answer, 1 on a
bad time and 2 when the id is missing; the Telegram command replies with the end
and next fire in Manila time.

A snoozed one-off reminder skips its old slot and fires once at the snooze end
(or at its original time when that is later; a snooze never moves a reminder
earlier). A snoozed repeating reminder fires no slot before the end, skips the
held slots without catching them up, and resumes at its first cron slot at or
after the end. `nextSlot()` and `--list` point at that next fire, and the list
shows `snoozed until … Manila`; `checkReminders()` rejects an orphan snooze or
one with no valid end.

## Editing a reminder

`ava-remind --edit <id>` and Telegram `/remind edit <id> <field> <value>`
change a reminder without cancelling it or rewriting its line. The CLI accepts
at least one of `--text "<text>"`, `--prompt "<text>"`, `--at "<when>"`,
`--repeat "<cron|none>"` and `--chat "<chat>"`; `--at` takes the same Manila
forms as `--add`, an empty `--prompt ""` clears a prompt, and `--chat` trims the
name but refuses an empty or multi-line value. `--due` sends the edited chat. Every change appends one `edit` line and
keeps the earlier reminder, fire, snooze, cancel and edit lines. If a repeating
reminder is changed to a future one-off, receipts from before that conversion
are retained but do not lock edits or snoozes of its new unfired slot. An
already-receipted effective slot cannot be reopened, and after the new one-off fires
(including at its snooze end) it is terminal. Missing,
cancelled and already-fired one-off reminders, including a one-off that fired
at its snooze end, bad or empty text, bad times
and bad cron lines are refused without changing the journal; the same value is
reported as no change. The CLI exits 0 for an edit or no-change answer, 1 for a
bad value, and 2 for a missing id or no fields to change. Telegram uses
`<field>` as `text`, `at`, `prompt` (with `-` to clear), `repeat` or `chat`, and
answers a bad or missing target without changing the journal.

## The heartbeat

The `*/30 * * * *` beat runs `node scripts/heartbeat.mjs plan`, and `plan` now
runs the reminder pass first: every due reminder is sent to
`AVA_TELEGRAM_CHAT_ID` with `TELEGRAM_BOT_TOKEN`, and each slot is marked only
after the send returns. Without a token nothing is sent and nothing is marked, so
a run that cannot deliver does not eat the reminder. Run `heartbeat.mjs remind`
to do only the reminders.

`patches/ava-remind/ava.yml.step.patch` is the same step written out in the
workflow, for a run that would rather see it there than inside `plan`. It is a
patch and not an edit because the automation token cannot write
`.github/workflows/`.

## Telegram

```
/remind 8:00pm standup
/remind in 2h check the oven
/remind tomorrow 9am water plants
/remind next friday 8:00pm call mum
/remind 2026-12-14 15:00 call mum
/remind every 0 9 * * * check the repos
/reminders
/remind off r-000001
/remind snooze r-000001 in 10 minutes
/remind edit r-000001 text call dad
/remind edit r-000001 at 15:30
/remind edit r-000001 repeat 0 9 * * *
/remind edit r-000001 prompt say happy birthday
```

`remindCommand()` in `reminders.js` answers each one as text, and every answer
says the next fire in Manila time. The site calls it with the journal it holds;
`scripts/ava-remind.mjs "/remind …"` runs the same function by hand.

## Numbers

`--due` at 10 000 reminders: 4.807 ms against 9.632 ms for the plain "parse every
line, then filter" version — **2.0×**, not 100×. The pass reads lines by prefix
and parses only the ones that can be due; the plain version parses all 10 000.
A whole heartbeat decision with 10 000 reminders on disk is 48.4 ms.
