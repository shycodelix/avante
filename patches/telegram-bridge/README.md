# Telegram bridge — a lane's answer, read from every shape, and the transport's tests

Base: `shycodelix-site` `main` = `0c0d21dc2dd1ec4b4c857f789bea9c26c8a49e38`
Head: `0c0d21dc2dd1ec4b4c857f789bea9c26c8a49e38` + the one patch in this folder
(`d254331` in the clone this patch was cut from).

Apply with:

```sh
cd shycodelix-site
git am patches/telegram-bridge/0001-*.patch
```

## What changes, and why

`lib/llm/router.js` — `replyFrom` read a lane's answer from `message.content`
(a string or an array of parts) and Gemini's `candidates[].content.parts`, and
nothing else. A lane that answered in `output_text`, in a Responses API
`output[]` array, or in `reasoning` / `reasoning_content` was marked
`empty reply` and dropped as if it had not answered at all. The free lanes in
the brief include reasoning models, so that was the difference between a reply
and "no lane answered".

`replyFrom` now reads the same shapes, in the same order, as the engine's
`replyText` (`packages/avante-engine-sdk/src/ai-cli.js` in `shycodelix/avante`,
shipped at `5f46946`): message content first, then `output_text`, the Responses
API `output[]` text, Gemini's parts, then `reasoning`, `reasoning_content`, a
top-level `reasoning` and `text`. Content wins over reasoning; the reasoning
fields are a fallback, so a model that sent both is not reclassified. The house
cleanup (fence stripping, 1,400-character cap) applies to whichever shape won.

`scripts/test-telegram-webhook.mjs` (new) — the transport
(`app/api/telegram/webhook/route.server.js`) had no test; only its pure half in
`packages/avante-engine/src/agent.js` was covered. The new file imports the real
`POST`/`GET` handlers and answers `api.telegram.org`, `/api/chat` and
`/api/shell` with a fake, so no key and no live bot are needed. It covers:

- a GET names the deployment and never the token;
- no `TELEGRAM_BOT_TOKEN` is a 503;
- a wrong secret, or none, is a 403 with nothing sent;
- a chat off the allowlist, and an unset allowlist, get no answer;
- a repeated `update_id` is answered once;
- a real prompt reaches the multi-lane router, the reply carries the answer and
  `lane: <label> (<model>)`, and `/model` afterwards reports the provider's real
  model id;
- two updates inside the 750 ms window become one prompt and one answer;
- a run where the router returns its persona fallback and `/api/shell` is
  rate-limited sends the diagnostic ("No model lane answered", the reason, and
  `Your prompt was kept`), never the bio;
- a router refusal falls to the shell lane before any diagnostic.

`scripts/test-llm.mjs` — one new test for `replyFrom` over those shapes, so the
copy cannot drift from the engine function unnoticed.

`package.json` — `check:llm` runs both test files.

## Checks that ran

- `npm run check:llm` in a worktree of `main` + this patch: **39 tests, 39 pass,
  0 fail** (26 existing LLM tests + 1 new `replyFrom` test + 12 webhook tests).
- Engine side: `node --test scripts/test-ai-cli.mjs` 38/38 and the full
  `npm test` green at `5f46946`, which is where `replyText` ships.

## Not covered

- No live message to `@avanteenginebot`: the saved bot token answers `401` from
  `getWebhookInfo`, and this workspace holds no `TELEGRAM_BOT_TOKEN` or lane key.
  Set a fresh `TELEGRAM_BOT_TOKEN` (and `TELEGRAM_WEBHOOK_SECRET`,
  `TELEGRAM_ALLOWED_CHAT_IDS`) in Vercel, re-set the webhook, then send one
  message and ask `/model`; the tests above are the behaviour it will show.
- No browser or Vercel deploy was run from here.
