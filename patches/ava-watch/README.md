# Ava = Buffy, part 11 — watchers, a wake from nothing

Live on `master`. This holds the same content as one patch.

- Base: `275cd04`
- Content of the head: `4a9de4f` (rule 4 added on top of `134690f`)
- Apply: `git apply 0001-watchers.patch`

## What it does

- `memory/watchers.jsonl`, append-only: an `order`, `schedule` or `command`
  watcher line, a `fire` line, a `stop` line. A watcher line is never rewritten;
  a `once` watcher writes its own stop line after one fire.
- An order watcher fires the moment its order ends (`finishOrder()`,
  `bot-order --finish`), and the wake carries the order's last reply.
- A schedule is the five-field cron the jobs use, read in Manila, keyed by the
  minute, so two beats in one minute are one wake.
- A command is started by the beat, waits up to five minutes, and its exit code
  and last 40 lines travel with the wake. A capped run is recorded as 124, so a
  wake is never half-written.
- A wake is a real turn: `wakeText()` gives the prompt plus what fired. Exactly
  `NO_REPLY` sends nothing; any other reply is sent; the fire is written either
  way.
- `node scripts/ava-watch.mjs` adds, lists, stops, prints what is due, takes a
  finished order, runs the commands and checks the file.

## Numbers at 10 000 watchers

- `--finished`: **9.372 ms**, against 13.709 ms for parse-every-line-and-filter —
  1.5×.
- `--due`: **39.390 ms**, against 18.046 ms — **0.5×, slower**. The plain filter
  never reads a cron line, so it does not answer the question.
- One beat pass adds **42.3 ms**.
- A cron match is a set lookup now: 100 000 matches in 89 ms.

The 100× rule is not met.

## The honest gap

- Rule (b) is not met: 20 deleted lines against 1 414 added. There was no watcher
  state in a second place to delete.
- No watcher is stored yet; nothing was invented, so the file appears with the
  first `--add`.
- The beat sends nothing on its own: the engine has no model in the beat, so the
  default decider says `NO_REPLY`. The site passes its own decider.
- Nothing was sent to a real chat from here; the send path is tested with a fake
  transport.

## Rule 4

Six invariant tests, section 11 of `scripts/test-ava-autonomy.mjs`: a watcher
line is never rewritten; one fire per slot across any number of `--due` calls and
two beats in a minute; a `once` watcher never fires twice; a capped command exits
124 and writes exactly one fire; `--check` exits 1 on an orphan fire; `NO_REPLY`
writes the fire and sends nothing. All six pass.

Two limits are written in `docs/ava-watchers.md`: the cap kills the command but
not children it forks, and two writers at the same instant are last-write-wins.
