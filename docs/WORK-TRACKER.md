# Shared work tracker

`ROADMAP_LEDGER.md` is the only list that counts. Every tool reads it first and
writes progress there, so Freebuff, Freemilk, Gemini, Ava, Avantev2bot and
ChatGPT/Codex never take the same item.

Sync note: when Buffy saves a new memory or rule, it is added to
`docs/andrew-rules.md` in the repo. Every entry point reads that file on every
turn; `/rules` shows it and `/remember <text>` appends one rule to it.

Clipfarm sunset note (Andy, 2026-12-17): the clipfarm repo is sunsetting. Send
no more updates or engine syncs to it. Keep clipfarm working inside Avante
Engine and Ava. `node scripts/check-clipfarm-sunset.mjs` guards this.

## Rules for every tool

1. Read `ROADMAP_LEDGER.md` and this file before starting work.
2. Skip `[x]` and `[~]` rows. Take one `[ ]` row only.
3. Claim one `[ ]` row by setting its status to
   `[~] <tool> <run> <UTC time>`, commit and push **before** work starts.
4. A lock older than 60 minutes, or a lock with no commit in the last hour, may
   be taken over. Write a note in the row and in `Next Queue` that says which
   lock was taken over and why.
5. Mark `[x] <sha> <UTC time> <tool>` only when a proof ran. The proof column
   names the command or live read and its result.
6. Append follow-ups to **Next Queue**. Do not add a second row for the same
   item.
7. Keep one row per item. Never put two `[~]` locks on one row.
8. Every consumer repo's `docs/roadmap.md` links back to this ledger and syncs
   on every push.

## Status grammar

| mark | meaning |
| --- | --- |
| `[ ]` | pending |
| `[~] <tool> <run> <UTC time>` | locked in progress; the row is the lock |
| `[x] <sha> <UTC time> <tool>` | done, with the commit and the proof that ran |
| `[!] waiting-on-andy` | needs Andy's account, money or decision |

Accepted tools:

| tool | who |
| --- | --- |
| `freebuff` | Freebuff |
| `freemilk` | Freemilk |
| `gemini` | Gemini |
| `ava` | Ava (Ava system prompt, CLI and heartbeat) |
| `avantev2bot` | Avantev2bot (`@avanteenginebot`) |
| `codex` | ChatGPT / Codex |

Run `node scripts/check-tracker.mjs` before you push. It fails on two `[~]`
locks on one row, an `[x]` without sha/time/proof, an unknown tool name, or a
lock with no time.

## Copy-paste prompt for Andy

```text
You are one of six tools sharing shycodelix/avante. Before you work, read
ROADMAP_LEDGER.md and docs/WORK-TRACKER.md. Use your tool name from that table.
Find one [ ] row, set it to [~] <tool> <run> <UTC time>, commit and push that
claim before you start. Never take an [x] or [~] row. If a lock is older than
60 minutes or has had no commit in the last hour, you may take it over with a
note in the row and Next Queue. When the check runs, set the row to
[x] <sha> <UTC time> <tool> with the command or live read in the proof column,
then push. Append any follow-up to Next Queue and do not make a second row for
the same item.
```
