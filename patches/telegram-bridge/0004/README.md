# 0004 — a greeting gets a greeting, and the lane keeps its base URL

Base: `shycodelix-site` `main` = `63985e6a5a20f32729b920f16c599e5c23bbd922`.
Applied on that exact commit; the patch checks clean with `git apply --check`
and applies with `git am`.

- Base SHA: `63985e6a5a20f32729b920f16c599e5c23bbd922`
- Head SHA after `git am`: `379597d` (your commit will differ: `git am` sets the
  committer and the date)
- Files: `packages/avante-engine/src/agent.js`, `app/api/telegram/webhook/route.server.js`,
  `lib/llm/router.js`
- Insertions 60, deletions 12

```sh
cd shycodelix-site
git am patches/telegram-bridge/0004/0004-fix-telegram-a-greeting-gets-a-greeting.patch
```

## What it fixes (Andy's 07:22 screenshot)

`hi` answered `hey / on it.hi. / it's giving 'on it'.` — the ack was glued to
his own text, a hello got a task ack, and the bit restated the ack.

- `agent.js` carries the engine's new `greetingFor` and `thanksFor`, the new
  `ackFor` (a greeting or a thank-you gets no ack) and the new `composeReply`:
  a greeting or a thank-you answers with one warm line and nothing else; the
  reader's own words are removed from the body; a body that opens with the ack
  keeps one ack; the bit goes last, at most one, and never restates the ack.
- The banned bit `it's giving 'on it'.` is deleted from `BITS.none`.
- `route.server.js` passes `prompt` to every `composeReply` call, which is what
  lets the greeting rule and the echo rule run.
- `router.js` adds `OPENAI_BASE_URL` to the pool memo's key, so a base URL
  change rebuilds the pool instead of reusing the old endpoints.

The new replies, from the engine's tests:

```
hi      -> hey
hey     -> hey
thanks  -> any time
are you doing the updates
        -> one sec, checking that
           <the facts block>
           we ball.
```

## Gate

`npm run check:llm` on a clean clone at `63985e6` with this patch applied:
**46 tests, 46 pass, 0 fail** (router, webhook and the vendored-copy guard).

## Not covered

- No live message: the reply is proved by the engine's tests and the site's
  gate, not by a message to the bot.
- The lane still falls to Pollinations until a lane key that answers exists.
  `OPENAI_BASE_URL` points at OpenRouter, and the key in `OPENAI_API_KEY` is not
  an OpenRouter key: a direct call answers `401`, "this is not an OpenRouter API
  key".
