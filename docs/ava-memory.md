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
