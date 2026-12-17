# ava-rules-sync/0001 — sync Andy's rules into Ava on every turn

Base SHA: `c0437da9e` (`chore(tracker): claim R-133 sync Andy's rules into Ava`).
Feature head: `bac9d2f9cc68600ac60852f989e1debc2a6f34e7` (`feat(rules): sync Andy's rules into Ava and load them on every turn`).

Apply from a clean checkout at the base SHA:

```sh
git apply patches/ava-rules-sync/0001/0001-ava-rules-sync.patch
```

The feature commit changes 27 files, **+850/−114** (the embedded copy of the SDK and
the rules doc accounts for a second copy of the source changes). It cannot be
halved without dropping the parser rewrite, the entry-point wiring, the command
handler, the Desktop OS chat change, the embedded copy or the tests.

## What changed

1. **`docs/andrew-rules.md`** is the 2026-12-17 snapshot from Buffy, with the
   sync note: when Buffy saves a new memory or rule, it is added to
   `docs/andrew-rules.md` in the repo. The same note is in `docs/WORK-TRACKER.md`.
2. **`rules-file.js`** parses every `##` section, both `-` bullets and `1.`
   numbered rules, while keeping the old `## Rules`, `## Preferences` and
   `## Learned rules` fields. `rulesBlock` carries every parsed rule (cap
   16,000 bytes) and `rulesForStatus` uses the same cap. It adds
   `parseRulesCommand`, `rulesCommand`, `/rules` and `/remember <text>`. A
   remembered rule is appended under `## Learned rules` as `- <rule> (remember,
   <day>)`, deduped case-insensitively; secret shapes and known stored secrets
   are refused and leave the file byte-identical.
3. **Every entry point** carries the rules block: CLI and engine agent loop
   (`scripts/ava-agent.mjs`), Telegram bot (`scripts/ava-telegram-bot.mjs`,
   reading the file fresh on every message), feeds/API and desktop surfaces
   (`feeds.js`, `scripts/ava-feed.mjs`), night lanes
   (`scripts/ava-night-worker.mjs`), and the existing prompt builders retain
   `systemPromptRewriter` and `botSystemPrompt`. The Desktop OS chat
   (`apps/ava-desktop` `ChatEngine`) reads the rules file fresh on every
   `system_prompt`, answers `/rules`, and appends `/remember` rules to the file.
4. **Secret shapes** in `ava-secrets.js` add GitHub fine-grained tokens,
   Telegram bot tokens, Google API keys, `token=`/`secret=`/private-key shapes
   and PEM private-key headers.
5. **Commands** `/rules` and `/remember` are in `SLASH_COMMANDS` and
   `TELEGRAM_COMMANDS`; the Telegram loop and the CLI agent handle them before a
   model turn; `feedCommand` and `feedApiRequest` handle them for the CLI, API
   and desktop feed surfaces.
6. **Embedded copy**: `scripts/build-embedded.mjs` carries
   `docs/andrew-rules.md`; `packages/avante-embedded/` is rebuilt.

## Proofs and invariants

`node --test --test-reporter=spec scripts/test-ai-cli.mjs scripts/test-ava-self-develop.mjs scripts/test-embedded.mjs scripts/test-ava-night.mjs`
passes **106/106**. `scripts/test-ava-self-develop.mjs` includes:

- **Bug property (parser cap/sections)**: the old parser saw 0 entries in the
  new multi-section file; the new test requires every section and every bullet
  or numbered rule to be parsed and to appear in `rulesBlock`. Old headings
  still parse.
- **`/remember` next turn**: a rule appended on Telegram appears in
  `docs/andrew-rules.md`, in `readEntryContext` on Telegram/desktop/CLI/API, and
  on the next `/rules` turn; a duplicate leaves the file byte-identical.
- **Secret property**: eight secret shapes and a known stored secret are
  refused by `/remember`; the file stays byte-identical.
- **Entry-point invariant**: the captured CLI/agent-loop system prompt, the
  Telegram system prompt on every message, desktop `runAsk`/feed, API
  `/api/feed` and `/api/rules`, and CLI `/remember` + `/rules` all carry the
  rules file and the new rule.

Other checks: `node scripts/build-embedded.mjs --check` pass, `npm run
typecheck` 0, `node scripts/check-tracker.mjs` pass, `node scripts/bot-status.mjs
--check` pass. Rust tests could not run here because `cargo` is not installed;
`apps/ava-desktop` has a new `ChatEngine` test for the rules prompt and
`/remember` secret refusal that must be run on a machine with Cargo.

No speed target and no speed claim. Invariants touched: rules are read fresh on
every entry point (proved by tests on all JS entry points and the Desktop
`system_prompt` test); a remembered rule is visible on the next turn (proved);
no secret is written (proved by the property test); the old section format
still parses (proved by the compatibility assertion).
