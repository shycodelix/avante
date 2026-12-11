# 0007 — the sponsor chip needs a real network, and the bot reports the money

Base: `shycodelix-site` main **`5dd712e`**. Head: `1e0b2c5`. Files: 7. **No
workflow file.** +164 / −19.

```sh
cd shycodelix-site
git apply patches/ads-gate/0001/0001-ads-gate.patch
```

## 1. The footer is hidden until a network exists (`AVANTE_ADS_LIVE`)

`packages/avante-engine/src/agent.js` now carries the engine's gate verbatim:
`ADS_LIVE_ENV`, `adsLive(env)`, `NO_AD_SURFACES` (tools, hud, gameplay),
`sponsorAllowed`, `sponsorCard({turn, settings, env, surface})`, and
`adsEnabled(settings, env)` which **needs the flag**. The old default ("on
unless switched off") is gone: that was the fake sponsor line.

Where the chip is drawn the gate is now called, not exported:

- `sites-static/serve.js` — the chat reply and the throttled reply return
  `sponsor: adsLive(env) ? pickSponsor(...) : null`.
- `lib/llm/router.js` — health's `sponsor` is `null` and it reports `adsLive`.
- `components/Freemilk.js` already renders nothing for a falsy `sponsor`, so the
  footer is hidden with no UI change.

## 2. The bot's `/model` and `/status` say what answered, and the money

`app/api/telegram/webhook/route.server.js`:

```
Answered by z-ai/glm-5.4 on openrouter:z-ai/glm-5.4, 578 ms.
Money: Free $0 tier.
Paid lanes: off (no-limit). Free lanes only.
```

`modelReport` and `moneyLine` are the engine's own functions, copied into the
site's vendored agent half and added to the parity list in
`scripts/test-agent.mjs`, so a re-vendor that drops them fails there. The money
line comes from `readBalance` (60 s cache) and `paidMode`; a 402 or 403 still
drops every paid lane.

## Gate

- `npm test`: **470 tests, 470 pass, 0 fail**.
- `node --test scripts/test-llm.mjs`: 41 pass (the sponsor is `null` with no
  flag, a label with `AVANTE_ADS_LIVE=true`).
- `scripts/test-agent.mjs`: 17 pass, including the 99-name parity list.
- `scripts/test-telegram-webhook.mjs`: 19 pass.

## Not checked

The Telegram reply text is proven by the unit tests, not by a real message to
`@avanteenginebot`; that needs the bot token and a chat, which I do not have.
