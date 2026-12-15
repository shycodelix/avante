# 0002 — watchers and schedules (part 2)

- Base: `ce7f7a7737e5db79dd4b7d40477e7fba4ae2156d` (`ce7f7a7`)
- Content head: `5ac0bbe86aee304a842f316c93a41517765429f5` (`5ac0bbe`)
- Apply: `git apply patches/ava-parity/0002/0002-watch-schedule.patch`
- Lines: **+467 / −55** (8 files)

## What it adds

- **Reminders with a prompt and next fire.** A reminder line may carry
  `prompt` (`--prompt "…"`), written when it was set. `reminderWakeText()` sends
  that prompt first, then the reminder and Manila time. `addReminder()` returns
  `next` as a Manila instant, and `--add` prints `; next <date time> Manila`.
  One-off and repeating cron reminders still fire once per slot.
- **Job watchers.** New kind `job`: `finishedWatches()` wakes on `finished`,
  `failed`, `stopped` (exit 124) or `asking` (explicit status or a `Question:`
  line), and `wakeText()` names the job, state, exit code and question.
- **App event watchers.** New kind `app` with `spec` `app:event` (Gmail
  new-email, Calendar new-event, Slack new-message, GitHub new-issue/new-commit,
  wildcards): narrow `filters` matched against event fields, one wake per
  `app:event:id`, never twice. CLI `--add-app`, `--app-event`, `--filters`.
- **Pause, resume, retune.** Append-only `pause`, `resume` and `tune` lines; the
  watcher line is never rewritten. A paused watcher never fires; tune changes
  `prompt`, `filters`, `label` or `once`. `checkWatches()` validates every new
  line kind, orphan tune/pause, and bad filters.
- **Schedule next fire.** `nextWatchFire()` and `--add-schedule`/`--list` print
  the next Manila slot; a one-shot or app watcher prints no false time.
- Heartbeat passes an optional `appEvent`, skips paused command watchers, and
  builds due reminder text through `reminderWakeText()`.

## Tests

`scripts/test-ava-parity-2-watch-schedule.mjs` — four properties: prompted
one-off reminder's next fire and one-shot behaviour; repeating cron next fire
and one fire per minute; job watcher across finished/failed/stopped/asking with
next-fire schedule check; app watcher filters, one wake per id, pause/resume,
retune and `checkWatches()` clean.

## Speed

No speed target; no timing claim. The existing watcher/reminder prefix scans
remain; new app watcher scanning reads the state once per incoming event.

## Rule 2

+467 / −55. The deletions replace old signatures and text lines in reminders,
watchers, the two CLIs and heartbeat. Existing modules were extended rather
than duplicated, so the change cannot be halved.

## Invariants

- A watcher fires once per slot/event id and a schedule says when it fires next.
- A watcher line is never rewritten: pause, resume and tune are separate lines.
- A paused or stopped watcher never fires; a once watcher stops itself.
- A job that is asking a question wakes as `asking` and carries the question.
