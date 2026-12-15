# 0005 — follow-up for work left unfinished

Item 3 (the missing half of reminders and schedules). Commit `b91719c` on
`freebuff/ava-parity` (on top of 0004). Ledger row R-103.
Patch: `0005-followup.patch` (+471 / −5 over 7 files).

## Outcome

Open tasks and open orders in `status.json` are followed up automatically: the
first Manila day a key is seen open starts its cycle, after 2 days still open it
earns exactly one follow-up for that cycle, closed work never fires, a reopened
key starts a new cycle, and a failed send is retried (the fire is written only
after a successful send). Titles are scrubbed of token-shaped strings.

## What changed

- `packages/avante-engine-sdk/src/followups.js`: `memory/followups.jsonl`
  append-only (seen, close, fire), `openWorkFromStatus`, Manila-day diff,
  `dueFollowups` (`commit: false` for caller-marked sends), `markFollowupFired`,
  `checkFollowups`.
- `scripts/heartbeat.mjs`: `fireFollowups()` called by `plan` after reminders
  and before watchers.
- `scripts/ava-remind.mjs`: `--followups [--status] [--days]`, and `--check`
  validates the follow-up journal too.
- `scripts/test-ava-followup.mjs`: threshold, once-per-cycle, close/reopen,
  failed-send retry, secret scrub, broken journal checks.
- `docs/ava-reminders.md` follow-up section; guards and test-parts wiring.

## Speed target

None. No speed target and no timing claim; the numbers are Manila days.

## Invariants and tests

1. One follow-up per cycle after the Manila-day threshold; a second pass in the
   same day and a later day write nothing more for that cycle.
2. Closed work never fires; a reopened key gets a new cycle and one new wake.
3. A failed send writes no fire and is retried; a successful send writes one
   fire line; the journal stays append-only.
4. A secret-shaped title is redacted before writing; `checkFollowups` catches
   orphans, duplicate slots, unknown kinds and non-JSON lines.

## What is next / decisions

Nothing required to use it: `node scripts/ava-remind.mjs --followups`. The
heartbeat sends the follow-up line when a Telegram token and chat are set;
without them the seen/close state is still recorded and the send retries next
beat. The person decides the threshold if 2 days is not right (`--days N` or
`DEFAULT_DAYS`).
