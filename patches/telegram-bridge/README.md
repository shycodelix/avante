# Telegram bridge — the lane's answer, and the facts the bot answers from

Base: `shycodelix-site` `main` = `0c0d21dc2dd1ec4b4c857f789bea9c26c8a49e38`.
Applied without conflict on `9e6e31f` (main after the engine pin move) while
this batch was written. Two patches, in order:

1. `0001-…` — the lane-answer shape fix, and the transport's first tests.
2. `0002-…` — the bot's context: a question about the run is answered from the
   engine's status file, not from a lane's guess.

```sh
cd shycodelix-site
git am patches/telegram-bridge/0001-*.patch patches/telegram-bridge/0002-*.patch
```

## Patch 1 — a reply is read from every shape a provider sends

`lib/llm/router.js` — `replyFrom` read only `message.content` and Gemini's
parts. A lane that answered in `output_text`, a Responses API `output[]`, or
`reasoning` / `reasoning_content` was marked `empty reply` and dropped. It now
reads the same shapes, in the same order, as the engine's `replyText`
(`packages/avante-engine-sdk/src/ai-cli.js`, shipped at `5f46946`). Content
wins; reasoning is the fallback.

`scripts/test-telegram-webhook.mjs` (new) — the transport had no test. It drives
the real `POST`/`GET` handlers against a fake network: token, secret, allowlist,
repeated `update_id`, a real prompt with the provider's model id, `/model`
reporting it, the 750 ms paste merge, and a total failure that says so instead
of sending the bio.

## Patch 2 — the bot answers from the run's own facts (section 12.4)

The 00:15 reply was "Nothing on the system says. Email shycodelix@gmail.com to
check." The transport worked; the bot had no facts. This patch gives it facts.

- `packages/avante-engine/src/agent.js` (the vendored engine agent layer) gains
  `isStateQuestion`, `contextFromStatus`, `statusBrief` and `botSystemPrompt` —
  the same functions as the engine's `ai-cli.js`, so the bot and the run read
  one source of truth.
- `app/api/telegram/webhook/route.server.js` reads `status.json` from the
  engine's `master` branch (`AVANTE_STATUS_URL` overrides it), caches it for
  60 s, and keeps the last good copy when a read fails.
  - A question about the work — "are you doing the updates", "is this being
    worked on now", "what changed", "status", "what's next" — is answered from
    that file. No lane is asked, so the answer cannot be a guess, and it names
    the source and the time it was read.
  - Any other prompt gets the same facts as a system message, plus the persona
    and the rule that forbids sending the reader to email anyone.
  - `/status` carries the brief beside the session counters.
  - `/model` reports `facts (no model)` when the last answer came from the file,
    rather than a model id that never answered.
- `scripts/test-telegram-webhook.mjs` — three new tests: a state question is
  answered from the file with no lane call, "is this being worked on now" takes
  the same path, and `/status` carries the run and the queue. The existing
  tests now assert the facts ride as a system message.

The file it reads is written by the engine's `scripts/bot-status.mjs` from
`.internal/HANDOVER_SUMMARY.md`, `plans/nightly-queue.md`, the open orders, the
sync ledger and `git log -1`. Those private files stay out of the public repo;
`status.json` carries headings, titles and ledger rows only.

## Checks that ran

- `npm run check:llm` on a worktree of site `main` with both patches:
  **42 tests, 42 pass, 0 fail** (27 LLM/router tests + 15 webhook tests).
- Engine: `node --test scripts/test-ai-cli.mjs` and `scripts/test-bot.mjs`
  green; the full `npm test` green at the engine commit that ships the facts.

## Not covered

- No live message was sent from here: this workspace has no `TELEGRAM_BOT_TOKEN`
  and no lane key. The facts path is proved by tests, not by a phone.
- `status.json` has to be on `master` before the bot can read it; the engine
  commit that adds it is pushed with this batch.
