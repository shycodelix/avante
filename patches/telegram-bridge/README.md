# Telegram bridge — the lane's answer, the facts, and the voice

Base: `shycodelix-site` `main` = `0c0d21dc2dd1ec4b4c857f789bea9c26c8a49e38`.
Applied without conflict on `9e6e31f` (main after the engine pin move) while
this batch was written. Three patches, in order:

1. `0001-…` — the lane-answer shape fix, and the transport's first tests.
2. `0002-…` — the bot's context: a question about the run is answered from the
   engine's status file, not from a lane's guess.
3. `0003-…` — the voice and the jokes (14.1, 14.1a), the memory and the tasks
   (14.3), and `/jobs` (14.4).

```sh
cd shycodelix-site
git am patches/telegram-bridge/0001-*.patch patches/telegram-bridge/0002-*.patch patches/telegram-bridge/0003-*.patch
```

## Patch 1 — a reply is read from every shape a provider sends

`lib/llm/router.js` — `replyFrom` read only `message.content` and Gemini's
parts. A lane that answered in `output_text`, a Responses API `output[]`, or
`reasoning` / `reasoning_content` was marked `empty reply` and dropped. It now
reads the same shapes as the engine's `replyText`, content first.

`scripts/test-telegram-webhook.mjs` (new) — the transport had no test. It drives
the real `POST`/`GET` handlers against a fake network.

## Patch 2 — the bot answers from the run's own facts (12.4)

`status.json` at the engine's `master`, read with a 60 s cache. A state question
("are you doing the updates") is answered from it with no lane; other prompts
get the same facts as a system message; `/status` carries the brief;
`/model` reports `facts (no model)` when the last answer came from the file.

## Patch 3 — voice, jokes, memory, `/jobs` (14)

- `packages/avante-engine/src/agent.js` gains the section-14 helpers from the
  engine's `ai-cli.js`: `VOICE_RULES`, `PERSONALITY`, `BITS`, `quipFor`,
  `ackFor`, `composeReply`, `stripMarkup`, `memoryFrom`, `taskFrom`, the cron
  functions, and the job commands. `contextFromStatus` now also carries
  `memory`, `tasks` and `jobs` from `status.json`.
- Every reply is composed: an ack first, the answer, one bit, the lane last.
  A real hop gets a quiet line; the shell fallback gets the weak-lane bit; a
  total failure gets the red bit before the plain facts. No reply has two bits.
- `/jobs` lists the schedule from `status.json`; `add`, `pause`, `resume` and
  `rm` dispatch the engine's `jobs` workflow with the command text, and the
  reply says so in one line (or names why the dispatch did not go through).
- The lane prompt now carries the voice rules, the personality rules and the
  memory lines, so a lane answers in the same voice the facts path uses.

## Checks that ran

- `npm run check:llm` on a worktree of site `main` with all three patches:
  **46 tests, 46 pass, 0 fail** (27 router tests + 19 webhook tests).
- `node --test scripts/test-agent.mjs` (the vendored-copy guard):
  **17 tests, 17 pass** — its export list now names every section-14 helper.
- Engine: `scripts/test-bot.mjs` 19/19 and the full `npm test` green before the
  push that carries the same functions.

## Not covered

- No live message: this workspace has no `TELEGRAM_BOT_TOKEN` and no lane key,
  so the ten-prompt check in 14.6 has not been run. It needs Andy's phone.
- A scheduled job is stored and listed, but nothing runs it yet: there is no
  agent in GitHub Actions to execute a free-text prompt. The next step is a
  runner that posts the job's prompt to the bot's own route.
