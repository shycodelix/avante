# Ava's notes in the prompt

One block, built once per turn, from `memory/facts.jsonl`. It is in every
prompt: Telegram, the terminal and a CI worker read the same bytes.

## The block

```
<ava-notes>
your notes from earlier turns, one per line, oldest first.
read them each turn, and do not repeat them back unless the person asks what you remember.
<one fact, exactly as it was saved>
…
</ava-notes>
```

- **Order:** oldest first, by `(day, id)`, never the journal's line order.
- **Words:** each line is the fact exactly as saved. The block adds no bullet
  and no edit.
- **Once:** a fact that was saved twice is one line. A replaced fact and a
  forgotten fact are not in the block at all.
- **No facts, no block:** the header is never sent on its own.
- **Cap: 4 096 bytes** (`NOTE_CAP` in `packages/avante-engine-sdk/src/recall.js`).
  Past the cap the **oldest** notes are left out first, because the newest note
  is the one the turn is about. When something was left out the block says so in
  one line: `(N older notes left out to keep this under 4096 bytes)`. When
  nothing was left out, that line is absent.
- **Pure:** the block is a function of the live journal only. The same journal
  gives the same bytes, so a turn can be replayed.

## Where it is built

`packages/avante-engine-sdk/src/plugins/system-prompt-rewriter.js` calls
`promptBlock(notes, { cap })` in its `prompt` hook, so the block is part of the
prompt every surface composes. `npm run memory:notes` prints the same block,
which makes it easy to see what the next turn will read.

## What is not here

The live Telegram reply is composed in the site repo (`shycodelix-site`,
`lib/llm/router.js`), not in this one. This repository owns the engine and the
block. A consumer feeds it by passing the journal's text as `notes` to the
`prompt` hook — one argument. That call is not made here.

## The published notes (`status.json`)

The live Telegram bridge has no checkout. It reads
`https://raw.githubusercontent.com/shycodelix/avante/master/status.json` and
turns `status.memory` into the "What you already know" part of the prompt.

`scripts/bot-status.mjs` now writes that array from the same journal and the
same ranker the prompt block uses, through `notesForStatus()` in `recall.js`:
the live facts, oldest first, one string each, exactly as saved, each once.

- **Cap: 20 entries**, the drop marker included. Past 20 the newest are kept and
  the oldest dropped, and the first line says so: `(N older notes left out)`.
- No `<ava-notes>` tags, no Markdown bullets, no duplicates.
- `node scripts/bot-status.mjs --check` fails when `status.json` is stale, and
  `scripts/test-ava-autonomy.mjs` fails when `status.json`'s `memory` is not what
  the journal gives today — that test runs in the CI step, so a stale file is
  caught on every push.
- The hand-written `MEMORY.md` is gone: its nine lines are facts in the journal
  now (`who: repo`, day `2026-12-14`), so there is one list, not two.

## The published thread (`status.thread`)

The live reply cannot open a journal file: Vercel has no checkout, and the file
lives in this repo. So the thread travels the same way the notes do.

`scripts/bot-status.mjs` reads the journal the bot answers from — the chat named
by `AVANTE_CHAT`, or the newest file under `memory/threads/` — and writes
`status.thread` through `threadForStatus()` in `thread.js`:

```json
"thread": [
  { "who": "andy", "day": "2026-12-14", "text": "Thread piece landed — thanks. ..." },
  { "who": "ava",  "day": "2026-12-14", "text": "The thread piece is in, and CI is green." }
]
```

- **The last 12 turns**, oldest first, the newest last. `who` is `andy` or `ava`.
- **Each turn is cut at 300 characters** in `status.json`, and a cut turn ends
  in `…`; `…` counts inside the 300. The journal keeps the full words. Unicode is
  not cut in half: a surrogate pair stays whole, and a line break becomes one
  space, so one turn is one line.
- **A fold line is not a turn.** A fold makes the prompt small; it never enters
  this array.
- `--check` fails when `thread` is not what the journal gives today, and
  `scripts/test-ava-autonomy.mjs` asserts the same, so a stale array cannot ship.
- The site writes the array into the prompt as *What was said before (earlier
  turns of this thread, oldest first):*, before the facts. `botSystemPrompt()`
  builds the same block in the engine, so a test can read the real prompt.

Read it from the end of the journal, never the whole file: at 10 000 turns
`threadForStatus()` takes 0.012 ms, against 5.208 ms to split and parse every
line.

## Lasting preferences saved without a separate command

`memoryIntent(text)` reads a turn for two things only: an explicit request to
remember (`remember that …`, `keep in mind …`, `save this …`, `note …`) and a
lasting preference (`from now on …`, `I prefer …`, `I always …`, `call me …`,
`my name is …`, `my timezone is …`, `I'm allergic to …`). A question, a
one-off instruction and anything over 400 characters are never kept.
`rememberFromText(journal, text, { who, day })` saves the fact word for word
through the same append-only journal as `saveFact`; the same words twice leave
the journal byte-identical. `node scripts/ava-memory.mjs remember "from now on
keep replies to two lines"` runs the same path by hand. The fact is in the
prompt block on the very next turn because the block reads the live journal.

The whole thread is still kept word for word in `memory/threads/<chat>.jsonl`
and `node scripts/ava-history.mjs <chat> --day <day>` or `--query "<words>"`
prints the original turns, folded or not, byte for byte.

### One-line site patch, ready to land

The site keeps only the first 20 entries. It should keep the newest 60 instead,
so the marker line and the newest notes all survive:

```diff
-  memory: contextFromStatus(status).memory.slice(0, 20)
+  memory: contextFromStatus(status).memory.slice(-60)
```

in `packages/avante-engine/src/agent.js` of `shycodelix-site`. Andy lands that on
the site himself. This repo does not push to a consumer.
