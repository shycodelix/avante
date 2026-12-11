# The Avante rollout ledger

One canonical ledger of what is done and what is open, shared by every
consumer (`shycodelix-site`, `clipfarm`, `avanteesports` mirror this file).
An item is `[x]` only with a commit SHA; a consumer skips `[x]` items
automatically, so finished work is never duplicated across repos. New rows
come from a pass's roadmap output, in the `go next` format:
`- [ ] \`<repo>:path/to/file\` — <atomic change & expected outcome>`.

## Done

- [x] `avante:crates/avante-engine/src/absorb.rs` — the absorption gate in
  std Rust (`cbadb1d`, `08c6af7`): four stages, permissive licences only,
  a 40-character SHA or a refusal.
- [x] `avante:packages/avante-engine-sdk/src/ai-cli.js` — 750 ms message
  coalescing and `/absorb` in the command table (`08c6af7`).
- [x] `avante:THIRD_PARTY_NOTICES.md` — the absorption ledger opens with
  Rune (`469da01`).
- [x] `avante:.github/workflows/buffy.yml` — the Buffy worker: verifies the
  tree with its own checks and lands a base64 patch only when green
  (`de4ad1d`).
- [x] `site:lib/llm/router.js` — the worker's lanes read the Node host's env
  (the Proxy fallback in `app/api/[...path]/route.server.js`) and the bot
  asks the chat router first (`6751e82`).
- [x] `site:sites-static/serve.js` — `OPENAI_BASE_URL` is treated as a base,
  and a failed keyed lane says so (`57c1597`).
- [x] `site:lib/llm/router.js` — the sticky lane guarantee and the verified
  OpenRouter lane table (`b00041d`).
- [x] `site:app/api/telegram/webhook/route.server.js` — `/improve all
  <instruction>` dispatches to every wired repo (`fa0b7ad`).
- [x] `site:lib/llm/router.js` — the balance gate: a $0 free open-weight
  tier by default and a paid tier that unlocks only on credit above the
  reserve; 402/403 drops the tier mid-request (this pass).
- [x] `avante:packages/avante-engine-sdk/src/ai-cli.js` + the vendored
  mirror + `crates/avante-engine/src/telegram.rs` — `/ava` alias, `/sync`
  matrix, `/skills` router (this pass).

## Open

- [ ] `site:lib/telegram/sessions.js` — per-chat lane memory and a sessions
  read endpoint, blocked on choosing a KV that survives a cold start; the
  per-instance memory a cold start loses would make `/model` lie.
- [ ] `avante:crates/avante-cli/src/lib.rs` — the `bot telegram`
  long-polling subcommand behind a `teloxide` feature gate, blocked on a
  Rust host to regenerate `Cargo.lock` (CI clippy runs `--locked`).
- [ ] `clipfarm` + `avanteesports` — pin check (`npm run sync:check`) on a
  machine holding the clones; neither is reachable from this chat.
- [ ] `shycodelix-site:scripts/workbench-browser.mjs` — the `.ow-phone`
  visibility failure needs a fresh preview republished (Run) before it can
  be inspected live.
- [ ] `avante:packages/avante-engine-sdk/src/ai-cli.js` — a scheduled
  heartbeat that dispatches `syncLedger`-verified pin checks on a cron, once
  a consumer repo is reachable from the runner.
- [ ] Ads stay off (`AVANTE_ADS_LIVE=false`) until a real paying network
  (EthicalAds / Carbon Ads) is wired; the sponsor slot renders nothing until
  then.