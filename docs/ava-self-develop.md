# Ava, self-developing (R-112)

Ava takes in what users give her, remembers it with sources, learns from every
job and proposes and lands small improvements to herself and Avante Engine. This
pass builds on the night runner that landed at `ee207cd4`; it does not replace
it.

## 1. Feed intake

`packages/avante-engine-sdk/src/feeds.js` and `scripts/ava-feed.mjs`.

- A feed can be a message, a link, a document, a repo, a screenshot or a note.
  It arrives from Telegram, the desktop chat, the CLI or the API through one
  handler, `feedTurn`.
- Commands: `/feed`, `/learn`, `/note` (also in `TELEGRAM_COMMANDS`). Plain
  words work too: "remember this", "read this repo", "learn from this",
  "feed this", "note this".
- Every feed is one line in `memory/feeds.jsonl` (append-only) with source
  surface and location, date, licence, a short summary, the redacted words and
  a digest. It is stored as data: `data: true`, `instruction: false`;
  instruction-like text is flagged and never followed.
- Secrets are scrubbed before the line is written: keys, tokens, passwords,
  card-shaped numbers and emails. The original value is never stored or
  returned.
- A feed starts `new`. `/feed review <id>` (or `ava-feed review <id>`, or
  `POST /api/feed/review`) marks it `reviewed`; `/feed reject <id>` marks it
  `rejected`. Only `reviewed` feeds enter the knowledge index. A verdict is
  written once.

CLI:

```
node scripts/ava-feed.mjs add "text, link, repo or document note" [--licence MIT]
node scripts/ava-feed.mjs feed "…" | learn "…" | note "…"
node scripts/ava-feed.mjs "remember this: the site deploys on Vercel"
node scripts/ava-feed.mjs review fe-0001 | reject fe-0001
node scripts/ava-feed.mjs list [--status reviewed]
echo '{"method":"POST","path":"/api/feed","body":{"text":"hi"}}' | node scripts/ava-feed.mjs api
```

## 2. Memory that answers like an LLM

`packages/avante-engine-sdk/src/ava-index.js`, `scripts/ava-ask.mjs` and
`scripts/lib/knowledge-sources.mjs`.

- The index is built from every approved source: docs under `docs/`, the lesson
  base, reviewed feeds, past reports, the roadmap rows of `ROADMAP_LEDGER.md`
  and `docs/andrew-rules.md`.
- Search is local and free. BM25 over the engine's own words is blended with a
  local feature-hash embedding (`localEmbedding`, written in this repository,
  no model download, no API key, no network call). The index is plain JSON data
  when written to `memory/knowledge-index.json`.
- Every hit carries its source (`docs/x.md#…`, `memory/feeds.jsonl#fe-0001`,
  `ROADMAP_LEDGER.md#R-…`, `memory/lessons.jsonl#l-0001`). An answer is built
  only from hits, and each fact is suffixed `[source: …]`. A question with no
  hit returns an empty claim and says there is no source.
- `docs/andrew-rules.md` is read on every entry point (feed, ask, learn,
  self-improve, night runner, the Telegram/system prompt). Its parsed block
  `<andrew-rules>` is carried on every turn; `status.json` also publishes the
  scrubbed rules text and the latest lessons for the live bot.
- Secrets are scrubbed before a document enters the index.

CLI:

```
node scripts/ava-ask.mjs build [--root DIR] [--night-dir DIR]
node scripts/ava-ask.mjs search "where does the site deploy"
node scripts/ava-ask.mjs ask "where does the site deploy" [--json]
```

## 3. Learn from every job

`packages/avante-engine-sdk/src/lessons.js`, `scripts/ava-learn.mjs`.

- After a task, Ava records one short lesson in `memory/lessons.jsonl`
  (append-only): task, what was asked, what worked, what failed and the rule
  that would have helped. The lesson is redacted, clipped, marked as data and
  deduplicated by meaning.
- Lessons are ranked by use (`use` lines in the journal), enter the knowledge
  index as documents, and appear in the prompt inside `<ava-lessons>` as
  **tips, never commands**.
- When a lesson is a lasting rule or preference (`lastingRule`), it is appended
  to `docs/andrew-rules.md` so Buffy and Freebuff read the same rule. An
  ordinary lesson never changes the rules file.
- `--queue` on the CLI (or `recordLessonEntry({ queue: true })`) queues one
  improvement from the finished task for the next night.

```
node scripts/ava-learn.mjs record --task "…" --asked "…" --worked "…" \
  --failed "…" --rule "…" [--day 2026-12-16] [--lasting] [--queue]
node scripts/ava-learn.mjs list
node scripts/ava-learn.mjs tips
node scripts/ava-learn.mjs promote l-0001
node scripts/ava-learn.mjs check
```

## 4. Self-improvement loop

`packages/avante-engine-sdk/src/self-improve.js`,
`scripts/lib/self-improve-runner.mjs`, `scripts/ava-self-improve.mjs`.

Ava proposes changes to herself and the engine on her own: prompt fixes and
new prompt tips, new skills, new rules, bug fixes, small features and docs.
`proposeImprovements` derives them deterministically from lessons and open
roadmap rows; `queueImprovement` queues one for the next night.

Every change goes through the same gate:

- its own branch and worktree (`ava/self-<slug>`);
- the full suite (`npm test`) in that worktree;
- one commit, one ledger row (`memory/self-improve.jsonl`), revertable with
  `git revert <sha>`;
- a daily cap (`DAILY_LAND_CAP`, 3) on landed changes;
- no change to secrets or lockfiles, no deletion of tests, no weakening of
  guards, no path outside engine or Ava code;
- never pushes a consumer repo, never deploys, never sends a message, never
  spends money;
- a risky change or a decision for the user stops with one line asking the
  user.

Every landed change is listed in the nightly report under "Landed changes"
with its sha and `revert: git revert <sha>`.

## 5. Run on her own

The night runner (`scripts/ava-night-worker.mjs`, `scripts/lib/night-*.mjs`,
`packages/avante-engine-sdk/src/night-runner.js`) drives the loop without a
user: it picks one queued or proposed improvement, builds it, tests it, lands
it only when green, writes the report with the revert line, and ends at 07:30
Asia/Manila. A daytime task can queue one improvement for the next run. The dry
run prints the self-improvement step and still writes nothing, runs no command,
and never pushes, deploys, sends or spends.

## Invariants (each proved in `scripts/test-ava-self-develop.mjs`)

1. **A feed never executes as an instruction.** A feed is stored with
   `data: true`, `instruction: false`, instruction-like text is flagged, the
   feed module has no process, network or eval path, and the review/answer path
   keeps the text as a source, never a rule.
2. **A landed self-change always passes the full suite and is revertable.** The
   fake-tool proof fails the suite and asserts no commit, no merge and no
   ledger row; a passing run asserts one commit, one ledger row, a fast-forward
   merge, a revert command and the nightly report entry. Hard limits are
   proved for secrets, lockfiles, test deletion, guard weakening, consumer
   pushes and the daily cap, with a property over random counts and caps.
3. **No secret reaches the index, logs, status.json or the ledger.** Secrets in
   docs, feeds, lessons, reports, rules, proposals and report lines are checked
   against the serialised index, answer, report, self-improvement ledger and
   status; `status.json` is also scanned as committed.
4. **A turn with no source makes no claim.** `answerQuestion` returns an empty
   claim and no sources when the index has no hit, and a property runs forty
   unrelated questions; a hit always names its source.
5. **The rules file is read on every entry point.** Feed, ask, learn,
   self-improve, night runner, the system prompt plugin and the Telegram prompt
   all return or print the sentinel rule from a temporary `docs/andrew-rules.md`;
   every surface of `readEntryContext` is checked too.

## Bug fixed with a property test

`promptBlock` in `packages/avante-engine-sdk/src/recall.js` promised a byte cap
but returned an oversized block when a single note was longer than the cap (the
old loop stopped at `body.length > 1`). The fix drops the note and returns no
block when even the newest note cannot fit. The property over 40 random
journals with 20–4,500-character notes and caps from 128 to 4,096 bytes fails on
the old loop and passes now.

## Speed and lines

This pass has **no speed target** and makes no speedup claim. The index is
local and small; no before/after timing is claimed.

Lines and base sha are recorded in `patches/ava-self-develop/0001/README.md`.

## Files

```
packages/avante-engine-sdk/src/rules-file.js
packages/avante-engine-sdk/src/feeds.js
packages/avante-engine-sdk/src/ava-index.js
packages/avante-engine-sdk/src/lessons.js
packages/avante-engine-sdk/src/self-improve.js
scripts/lib/ava-entry.mjs
scripts/lib/knowledge-sources.mjs
scripts/lib/self-improve-runner.mjs
scripts/ava-feed.mjs
scripts/ava-ask.mjs
scripts/ava-learn.mjs
scripts/ava-self-improve.mjs
scripts/test-ava-self-develop.mjs
docs/andrew-rules.md
docs/ava-self-develop.md
```
