# Ava = Buffy, part 6 — her notes in the prompt of every turn

The change is on `master` already. This holds the same content as one patch.

- Base: `a3ed76d`
- Content of the head: `7a7dc52`
- Apply: `git apply 0002-notes-in-the-prompt.patch` (11 files, +660 / −64)

## What it does

- **One block, every turn.** `system-prompt-rewriter.prompt()` calls
  `promptBlock(notes, { cap })` from `recall.js`. Telegram, the terminal and CI
  all read the same `<ava-notes>` block: the live facts, one per line, oldest
  first, exactly as saved.
- **Cheap.** 4 096 bytes (`NOTE_CAP`), noted in `docs/ava-memory.md`. Past the
  cap the oldest notes go first, and the block says how many only when some
  were left out. No facts, no block — never a bare header.
- **Read from the end.** An ordered journal (every journal that only appends is)
  is read from its last line until the cap is full, so a turn does not parse
  1 000 records; a file that is out of order takes the full read and sort.
- **Four properties and one number**, in `scripts/test-ava-autonomy.mjs`, which
  the CI step already runs.

## Numbers, measured at 1 000 facts

- Prompt build, 200 turns: **0.0033 ms without notes, 0.7721 ms with the block**
  (median; mean 0.8606, p95 1.2977). The block alone is 0.6688 ms median.
- The block is 3 982 of 4 096 bytes at the cap.
- The first version parsed the whole journal each turn: 1.2 ms. Reading from the
  end of an ordered file took it to 0.77 ms.

## The honest gap

- The live Telegram reply is composed in `shycodelix-site` (`lib/llm/router.js`).
  That repo must pass the journal's text as `notes`; the call is not in this one.
- A fact with a line break is refused at save, so a break cannot reach the
  prompt. That is by design, and it is tested as a refusal.
- Rule (b) of the pass, "delete half the code touched", is not met: 64 lines
  deleted against 660 added. The old prompt builder was 35 lines and is
  rewritten, not duplicated.
- Nothing was pushed to a consumer repo.
