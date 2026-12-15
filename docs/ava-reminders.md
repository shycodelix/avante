# Reminders that fire on his clock

"Remind me at 3pm to call mum" becomes one wake at that minute in Asia/Manila,
and one text.

## The file

`memory/reminders.jsonl`, append-only. One line per thing that happened:

```json
{"kind":"remind","id":"r-000001","chat":"main","text":"call mum","when":"2026-12-14T15:00:00+08:00","repeat":"none","created":"2026-12-14T09:00:00+08:00","fired":[]}
{"kind":"fire","id":"r-000001","slot":"2026-12-14T15:00+08:00","day":"2026-12-14"}
{"kind":"cancel","id":"r-000001","day":"2026-12-14"}
```

- A reminder line is **never rewritten**, so `fired` on disk stays `[]`. What was
  sent is the `fire` lines below it. The slot key is the reminder id plus the
  slot's Manila minute, so a heartbeat that runs twice in one minute sends one
  text and writes one line.
- A cancel is a line too: the file keeps what was asked and what was stopped.
- `repeat` is `none` or the same five-field cron the jobs use, matched against
  the Manila wall clock.

## Manila, always

Every time is read and compared as Asia/Manila (UTC+8, no daylight saving), not
as the machine's zone. `2026-12-14 15:00` is 15:00 Manila on any machine, and the
same input gives the same next fire under `TZ=UTC`, `TZ=America/New_York` and
`TZ=Asia/Manila`; a test starts a child process under each to prove it.

## The CLI

```
node scripts/ava-remind.mjs --add "2026-12-14 15:00" "call mum"
node scripts/ava-remind.mjs --add "8:00pm" "standup"
node scripts/ava-remind.mjs --add "every 0 9 * * *" "check the repos"
node scripts/ava-remind.mjs --due --now 2026-12-14T15:00:30+08:00
node scripts/ava-remind.mjs --list
node scripts/ava-remind.mjs --cancel r-000001
node scripts/ava-remind.mjs --check
node scripts/ava-remind.mjs "/remind 8:00pm standup"     the Telegram text
```

`--due` prints one JSON line per due reminder and marks the slot fired in the
same run. `--check` reads the journal and fails when a line is malformed or a
slot is fired twice. `--list` says the next slot in Manila time.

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
/remind 2026-12-14 15:00 call mum
/remind every 0 9 * * * check the repos
/reminders
/remind off r-000001
```

`remindCommand()` in `reminders.js` answers each one as text, and every answer
says the next fire in Manila time. The site calls it with the journal it holds;
`scripts/ava-remind.mjs "/remind …"` runs the same function by hand.

## Follow-up for work left unfinished

Open tasks and open orders in `status.json` are followed up automatically, in
`memory/followups.jsonl` (append-only):

```json
{"kind":"seen","key":"task:t1","title":"…","next":"…","day":"2026-12-14"}
{"kind":"close","key":"task:t1","day":"2026-12-16"}
{"kind":"fire","key":"task:t1","slot":"followup:task:t1:2026-12-14","title":"…","day":"2026-12-16"}
```

- A key is `task:<id>` or `order:<id>` from `status.json`.
- The first Manila day a key is seen open starts its cycle. After **2 days**
  (`DEFAULT_DAYS`, `--days N` to change) still open, it earns exactly **one**
  follow-up for that cycle and then stops nagging until it is closed and
  reopened. A closed key gets a `close` line and never fires; a reopened key
  starts a new cycle with a new first day.
- Titles and `next` lines are scrubbed with `redactText` before they are
  written: a token-shaped string becomes `[redacted]`.
- The heartbeat's `plan` calls `fireFollowups()` after reminders: it sends one
  Telegram line per due follow-up and writes the fire only when the send
  succeeded, so a failed send retries on the next beat. `commit: false` lets the
  caller mark after sending.
- `node scripts/ava-remind.mjs --followups [--status status.json] [--days 2]`
  prints the due follow-ups and marks them; `--check` also validates the
  follow-up journal.

The tests in `scripts/test-ava-followup.mjs` prove: one follow-up per cycle
after the Manila-day threshold; closed work never fires; a reopened key starts
a new cycle; a failed send is retried and a successful send marks exactly one
fire; a secret-shaped title is scrubbed; a broken journal fails `--check`.

## Numbers

`--due` at 10 000 reminders: 4.807 ms against 9.632 ms for the plain "parse every
line, then filter" version — **2.0×**, not 100×. The pass reads lines by prefix
and parses only the ones that can be due; the plain version parses all 10 000.
A whole heartbeat decision with 10 000 reminders on disk is 48.4 ms.
