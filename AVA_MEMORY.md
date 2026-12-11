# Ava's memory

The shared brain. Every consumer — Freebuff, Freemilk, the Telegram bridge
(`@avanteenginebot`), the Desktop OS `Terminal.app` — reads this file instead
of re-deciding what has already been decided. `[x]` work lives in
`ROADMAP_LEDGER.md` with its commit SHA and is never re-planned here; this
file is the *why* and the *where*, the ledger is the *what* and the *when*.
Deltas and pass-by-pass notes stay in `.internal/HANDOVER_SUMMARY.md`
(untracked; this repository is public).

## Identity and boundary

- **Ava is the 24/7 engineering manager.** `CEO → Ava → Worker Sessions`:
  Ava consolidates the work, fans a critical turn across lanes, and closes a
  session only through **VerifyBeforeClose** — goldens, Rust compile,
  declarations, **zero primitive-block fallbacks**, **zero downscales**.
- **The bridge plans mutations; it never performs them.** A serverless
  webhook holds no checkout and no toolchain, so `/improve` and `/absorb`
  hand back stage plans and dispatch a worker (`.github/workflows/buffy.yml`,
  `repository_dispatch: buffy`) that runs where git and the toolchains exist.
  Fail closed: no `GH_DISPATCH_TOKEN`, no dispatch.
- **No bio fallbacks.** A persona answer is never presented as a model
  answer. Every failure names its cause and the env var that fixes it.

## Where everything lives

| Thing | Home |
| :--- | :--- |
| Engine invariants | `ENGINE_CONTRACT.md` |
| Open work ledger | `ROADMAP_LEDGER.md` (mirrored to consumers) |
| Pass notes, private | `.internal/HANDOVER_SUMMARY.md` (untracked) |
| The bot's pure half | `packages/avante-engine-sdk/src/ai-cli.js` + `crates/avante-engine/src/telegram.rs` |
| The bot's Node transport | `shycodelix-site/app/api/telegram/webhook/route.server.js` |
| The lane rotation | `shycodelix-site/lib/llm/router.js` (+ its worker `sites-static/serve.js`) |
| The absorption gate | `packages/avante-engine-sdk/src/ai-cli.js` + `crates/avante-engine/src/absorb.rs` |
| Attribution | `THIRD_PARTY_NOTICES.md` (the absorption ledger opens with Rune) |

## Routing rules that became invariants

- **`OPENAI_BASE_URL` is a base, not an endpoint.** Both the chat pool and
  the shell's `lanesFor` append `/chat/completions` unless the value already
  ends with it; a base posted directly answers a 404 that reads as a broken
  key. (`57c1597`)
- **A facts-path lane string never lies.** When a keyed lane exists and
  fails, the diagnostic says so; when none is configured, it says that. The
  two variants replaced one hardcoded sentence that claimed "no keyed lane is
  configured" even when a key was set and failing.
- **The lane that answered last is asked first next turn** — the sticky
  guarantee (`orderPool`, promoted within its tier). No bait-and-switch: the
  model that picked up request 1 picks up request 50.
- **The paid lane tier is balance-gated**, fail-closed. No key, a null cap,
  a failed credit check or `AVANTE_PAID_LANES_ENABLED` unset all read as
  locked; a 402/403 mid-request drops the tier for the rest of the request.
  No spend is the default. (This pass.)
- **Memoisable state is per instance.** A serverless isolate's memory (the
  coalesce buffer, the `/model` lane memory, the seen-update set) is
  best-effort and dies with a cold start; an endpoint that would have to lie
  about it stays deferred until it persists server-side.
- **Terminal parity is folded, not gamed.** `components/Terminal.js` rides
  the legacy pixel-OS `Desktop.js`; the live contract is the desk terminal
  (`components/desktop/Apps.js`). A dead shell gets no features.

## Deployment map

- `shycodelix-site` on Vercel: the webhook (`/api/telegram/webhook`), the
  lane rotation, the Desktop OS. Env names the bridge reads:
  `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_ALLOWED_CHAT_IDS`,
  `GH_DISPATCH_TOKEN`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`,
  `OPENAI_BASE_URL`, `SHELL_MODEL`, `GROQ_API_KEY`, `GEMINI_API_KEY`,
  `CEREBRAS_API_KEY`, `AVANTE_PAID_LANES_ENABLED`, `AVANTE_MIN_CREDIT_RESERVE_USD`.
- `shycodelix/avante` on GitHub Actions: `ci.yml`, `engine.yml` (the manifest
  and wasm stamps), `buffy.yml` (the worker). Push order: avante first, then
  the consumers it dispatched; fetch + merge before every push, never a force.