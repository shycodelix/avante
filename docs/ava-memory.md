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

## The local status snapshot (`collect().memory`)

Public `status.json` at the engine's `master` carries only build metadata
(`version`, `engine.head`, `generated`) after commit `7a1bf498d`; it never
publishes notes, thread, rules, tasks, projects or queues. Trusted local
consumers call `collect(root)` from `scripts/bot-status.mjs`, which turns the
journal's notes into `collect(root).memory` from the same journal and the same
ranker the prompt block uses, through `notesForStatus()` in `recall.js`: the
live facts, oldest first, one string each, exactly as saved, each once.

- **Cap: 20 entries**, the drop marker included. Past 20 the newest are kept and
  the oldest dropped, and the first line says so: `(N older notes left out)`.
- No `<ava-notes>` tags, no Markdown bullets, no duplicates.
- `node scripts/bot-status.mjs --check` fails when public `status.json` is
  stale or carries extra fields, and `scripts/test-ava-autonomy.mjs` fails when
  `collect().memory` is not what the journal gives today.
- The hand-written `MEMORY.md` is gone: its nine lines are facts in the journal
  now (`who: repo`, day `2026-12-14`), so there is one list, not two.

## The local thread snapshot (`collect().thread`)

Public `status.json` no longer carries `thread`. A trusted local consumer calls
`collect(root)` from `scripts/bot-status.mjs`; it reads the journal the bot
answers from — the chat named by `AVANTE_CHAT`, or the newest file under
`memory/threads/` — and builds `collect(root).thread` through
`threadForStatus()` in `thread.js`:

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
- `scripts/test-ava-autonomy.mjs` asserts `collect().thread` matches the
  journal, and `bot-status --check` refuses any public `status.json` field
  beyond build metadata.
- `botSystemPrompt()` writes the array into the prompt as *What was said before
  (earlier turns of this thread, oldest first):*, before the facts, so a test
  can read the real prompt.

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
prints the original turns, folded or not, byte for byte. The `--query` match
ignores letter case for ASCII and non-ASCII letters and collapses repeated
whitespace in the query; the whole query is one substring, and the printed turn
keeps its original bytes.

### One-line site patch, ready to land

The site keeps only the first 20 entries. It should keep the newest 60 instead,
so the marker line and the newest notes all survive:

```diff
-  memory: contextFromStatus(status).memory.slice(0, 20)
+  memory: contextFromStatus(status).memory.slice(-60)
```

in `packages/avante-engine/src/agent.js` of `shycodelix-site`. Andy lands that on
the site himself. This repo does not push to a consumer.
