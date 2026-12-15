# ava-self-develop/0001 — feed intake, sourced memory, lessons, self-improvement and night loop

Base SHA: `18f69080a52ffe320403f47a56d6b5f11630013f` (`18f6908`).
Content head: `431754f8de4511bbe7234089c58dc09851837067` (`431754f`).
Published on `shycodelix/avante` `master` (head `9943a8a` at the time of this
writing, a merge of `origin/master` on top of the code commits, renumbering the
ledger row to R-112 after R-111 was taken by the FCC default lane). The patch
carries the pass delta on that base: the SDK modules (`feeds.js`,
`ava-index.js`, `lessons.js`, `self-improve.js`, `rules-file.js`) were already
carried into the base by the intervening merge history; this patch adds the
final APIs, wiring, CLI, tests, docs, rules file, status and ledger row.

Apply from a clean checkout at the base SHA:

```sh
git apply patches/ava-self-develop/0001/0001-ava-self-develop.patch
git apply patches/ava-self-develop/0001/0002-fix-feeds-and-report.patch
```

The pass adds **1,584 lines and removes 33** across 21 files in its three code
commits (`431754f`, `081a614`, `18a7364`; the new test suite, docs, the CLI and
the wiring). The patch files themselves are not counted in those numbers.

## What changed, per part

1. **Feed intake** — `feeds.js` and `scripts/ava-feed.mjs`. One handler,
   `feedTurn`, accepts a message, link, document, repo, screenshot or note from
   Telegram, the desktop chat, the CLI or the API. `/feed`, `/learn`, `/note`
   and plain phrases ("remember this", "read this repo", "learn from this")
   work. A feed is an append-only `memory/feeds.jsonl` line with source
   (surface + location), date, licence, short summary, redacted text, digest
   and `data: true`, `instruction: false`. Secrets (keys, tokens, passwords,
   card-shaped numbers, emails) are scrubbed before storage. Status is
   `new → reviewed | rejected`; only reviewed feeds enter the knowledge index.
2. **Memory index** — `ava-index.js`, `scripts/ava-ask.mjs`,
   `scripts/lib/knowledge-sources.mjs`. Builds a local index from docs, live
   lessons, reviewed feeds, past reports, roadmap rows and
   `docs/andrew-rules.md`. Search blends BM25 with a local feature-hash
   embedding (`localEmbedding`, written here, free and open source, no key, no
   network). Every answer fact carries `[source: …]`; a question with no hit
   returns an empty claim. `docs/andrew-rules.md` is read on every entry point
   and carried in `<andrew-rules>`; `status.json` publishes its scrubbed text
   and the latest lessons.
3. **Lessons from every job** — `lessons.js`, `scripts/ava-learn.mjs`.
   Append-only `memory/lessons.jsonl` lines with task, asked, worked, failed
   and the rule that would have helped; clipped, redacted, marked as data,
   deduped by meaning and ranked by use. Tips reach the prompt inside
   `<ava-lessons>` as tips, never commands. A lasting rule or preference is
   appended to `docs/andrew-rules.md`. `--queue` queues one improvement from a
   finished daytime task.
4. **Self-improvement loop** — `self-improve.js`,
   `scripts/lib/self-improve-runner.mjs`, `scripts/ava-self-improve.mjs`.
   Proposes prompt fixes, skills, rules, bug fixes, features and docs from
   lessons and open roadmap rows. A change runs in its own branch/worktree, in
   a single commit, only after the full `npm test` passes, with one ledger row
   and a `git revert <sha>` command. Hard limits: daily cap (3), no secrets or
   lockfiles, no test deletion, no guard weakening, no path outside engine or
   Ava code, no consumer push, no deploy, no send, no spend. A risky change or
   a user decision stops with one line. Landed changes appear in the nightly
   report under "Landed changes".
5. **Run on her own** — `ava-night-worker.mjs` and `night-runner.js`. The
   night runner at `ee207cd4` now runs one self-improvement step (pick one
   queued or proposed improvement, build, test, land only when green), writes
   the landed change and its revert line into the report, and ends at 07:30
   Asia/Manila. The dry run states the step and writes nothing.

## Proofs and invariants

`node --test --test-reporter=spec scripts/test-ava-self-develop.mjs` proves
the five invariants and the property tests:

1. a feed never executes as an instruction (data flags, flagging, no process/
   network/eval path in the feed module, reviewed text stays a source);
2. a landed self-change always passes the full suite and is revertable (failing
   suite lands nothing; passing run has one commit, one ledger row, merge, revert
   command, report entry; hard-limit checks; daily-cap property);
3. no secret reaches the index, logs, status.json or the ledger (docs, feeds,
   lessons, reports, rules, proposals, report lines, ledger, status; committed
   status.json scanned);
4. a turn with no source makes no claim (empty claim and no sources; 40-query
   property; a hit always names its source);
5. the rules file is read on every entry point (feed, ask, learn,
   self-improve, night runner, system-prompt plugin, Telegram prompt, every
   `readEntryContext` surface).

A regression fixed with a property test: `promptBlock` in `recall.js` returned
an oversized block when one note was longer than the byte cap; the property
over random journals and caps fails on the old loop and passes now. The
`test-ava-hermes` array comparison was corrected to `deepEqual` where present.

## Speed

**No speed target in this pass and no speedup claim.** The index is small and
local; BM25 plus local feature hashing is measured only for its own unit
behaviour, never as a before/after speedup.

## Rule 2 — lines

**+1,584 / −33** in the three pass commits (`431754f`, `081a614`, `18a7364`), 21 files
including the new test suite (789 lines) and docs. The pass is new capability
(feeds, index, lessons, self-improvement gate, night wiring) and cannot
honestly be halved; the deletions are the replaced lines in `recall.js`,
`ai-cli.js`, `night-runner.js`, `status.json` and the updated ledger/roadmap
lines.

## Decisions for the user

- The rules file `docs/andrew-rules.md` is seeded from the repo's existing
  rules and preferences. Future lasting lessons append under "Learned rules";
  review that file if any preference should be reworded.
- The night runner uses local branch/worktree + `npm test` as the gate; on a
  machine with no `node_modules`/cargo the full suite will fail and the change
  is not landed. That is deliberate.
- `status.json` now carries the rules text and the latest 20 lessons for the
  live bot; regenerate it with `node scripts/bot-status.mjs --write` whenever
  the rules file changes.

## Model

Built by the Ava chat agent in FreeMilk; the session does not expose an
underlying model identifier.
