# Ava = Buffy, part 10 — reminders that fire on his clock

Live on `master`. This holds the same content as one patch, plus the workflow step.

- Base: `526e612`
- Content of the head: `18d3d39`
- Apply: `git apply 0001-reminders-manila.patch` (11 files, +1427 / −8)

## What it does

- `memory/reminders.jsonl`, append-only: a `remind` line, a `fire` line per slot,
  a `cancel` line. A reminder line is never rewritten; the fire lines below it
  are what was sent. The slot key is the reminder id plus the Manila minute.
- Every time is Asia/Manila, computed from the instant. `2026-12-14 15:00` is
  15:00 Manila under `TZ=UTC`, `TZ=America/New_York` or wherever the machine is.
- A repeat is the same five-field cron the jobs use, matched on the Manila clock.
- `node scripts/ava-remind.mjs --add "2026-12-14 15:00" "call mum"`, `--due`,
  `--list`, `--cancel <id>`, `--check`, and `/remind 8:00pm standup` as text.
- `heartbeat.mjs plan` runs the reminder pass first, so the `*/30` beat delivers
  them. A send that throws is not marked, so nothing is eaten.

## The workflow step

`ava.yml.step.patch` adds a `Send the due reminders` step. It is a patch because
the automation token cannot push `.github/workflows/`. Without it the heartbeat
still sends, because `plan` does the pass itself.

## Numbers

- `--due` at 10 000 reminders: **4.807 ms** against **9.632 ms** for parsing
  every line and filtering — 2.0×, not 100×.
- One heartbeat decision with 10 000 reminders on disk: 48.4 ms.

## The honest gap

- The 100× rule is not met: a due pass must still look at every line.
- Rule (b) is not met: 8 deleted lines against 1 427 added. There was no
  per-reminder file and no whole-file rewrite to delete.
- No reminder is stored in the repo yet; nothing was invented. The file appears
  with the first `/remind`.
- Nothing was sent to a real chat from here: the send path is tested with a fake
  transport, and the heartbeat needs `TELEGRAM_BOT_TOKEN` and
  `AVA_TELEGRAM_CHAT_ID` in the workflow.
