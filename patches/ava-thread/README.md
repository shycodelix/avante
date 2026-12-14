# Ava = Buffy, part 8 — one thread that never restarts

The change is on `master` already. This holds the same content as one patch.

- Base: `84f1a70`
- Content of the head: `1170315`
- Apply: `git apply 0001-thread-that-never-restarts.patch` (14 files, +662 / −54)

## What it does

- **One journal per chat.** `memory/threads/<chat>.jsonl`, one line per turn:
  day, who, role, and the words exactly as given. A turn is never rewritten.
  A turn id already in the file is refused, so a retried send writes nothing.
- **A fold is a line too.** `foldThread()` writes `kind: "fold"`, id
  `d-<count>`, above the turns it covers. Every original line stays below it.
  A second fold of the same turns writes nothing.
- **The prompt** gets `<ava-thread>`: the latest fold plus the last 12 turns, in
  order, each once. It is built through the plugin's `prompt` hook, so every
  surface reads the same thread.
- **Read-back.** `node scripts/ava-history.mjs <chat> --day 2026-12-14`,
  `--query "exact words"` or `--all` prints the original turns, folded or not,
  byte for byte. `--append`, `--fold`, `--prompt` and `--check` are there too.
- **A restart continues the thread.** `createAgentSession` stores the journal,
  not a 200-row window, and reads an old `{rows}` blob once as the first turns.

## Numbers, measured at 10 000 turns

- Read the last 20 turns: **0.275 ms**, against **3.489 ms** for the old JSON
  blob — 12.7× faster.
- Build the prompt: **0.515 ms**, against **3.580 ms** — 7.0× faster. The fold
  covers 9 988 turns.
- The notes block from the last pass still costs 0.466 ms a turn at 1 000 facts.

## The honest gap

- The 100× rule is not met: the real ratio is 12.7×, and the old path only
  looked fast because it threw the history away.
- Rule (b) is not met: 38 lines deleted against 624 added. The window
  (`slice(-limit)` in `append` and `save`) is gone, not kept.
- A turn with a line break is refused at save, so a break never reaches the
  journal. That is by design and is tested as a refusal.
- The live Telegram reply still builds its own prompt in `shycodelix-site`. It
  feeds this journal by passing the text as `thread`; that call is not in this
  repo.
- Nothing was pushed to a consumer repo.

## 0002 — the live reply reads the thread (`9e81a67` → `7b71e61`)

- Base: `9e81a67`
- Apply: `git apply 0002-status-thread.patch` (11 files, +329 / −21)

`status.json` carries `thread`: the last 12 turns of the journal, `{who, day,
text}`, oldest first, each cut to 300 characters with a trailing `…`. A fold
line never enters the array. `bot-status --check` fails when the array is not
what the journal gives today.

Numbers: `threadForStatus()` at 10 000 turns takes 0.012 ms, against 5.208 ms to
split and parse every line (423.9×). The whole `bot-status --write` went from
67.1 ms to 79.3 ms, because it now writes 11 turns into the file.

Not proved: the writer is slower, not faster; 21 deleted lines are not half of
329; the site's own `agent.js` change is Andy's, not in this patch.
