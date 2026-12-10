# The Avante Engine contract

The invariants every pass assumes and no pass repeats. This file is the memory
the rollout protocol reads instead of restating; a change here is a change to
the contract, and it is a commit of its own. Deltas and pass-by-pass notes
live in `.internal/HANDOVER_SUMMARY.md` (untracked; this repository is public).

## The engine

- **Rust-first, dependency-free where it counts.** `crates/avante-engine` is
  SoA with `Handle { id, gen }`; the raw module under `public/avante/` carries
  **zero imports** and the typed module under `public/avante/pkg/` needs the
  wasm-bindgen glue. The two artifacts are never confused.
- **One contract, two ports.** Anything a surface needs that is also computed
  natively lives in Rust first (`sens.rs`, `device.rs`, `telegram.rs`) and is
  mirrored in the SDK's pure TypeScript (`physics-input.js`, the agent layer).
  Upstream wins on disagreement; the tests on both sides fail on the other
  side's drift.
- **The manifest is derived, and `engine.yml` owns it.** `avante.manifest.json`
  is stamped from the tree on every run and committed back on `master`. A
  branch's sources are one stamp ahead of its committed manifest; `ci.yml`
  stamps before the suite reads it, so an SDK change is not a permanent red.
- **The benchmark tables are the gate.** `benches/*.baseline.tsv` are checked
  on every push with the harness's calibration and three attempts; re-recording
  them is a deliberate act (`engine.yml`'s **Record the bench baselines** job),
  never a side effect of a push.

## The agent layer

- **`@avante/ai-cli` is two halves.** The `engine.*` command registry belongs
  to the Rust CLI (`crates/avante-cli`) and `docs/CLI.md`; everything below is
  the pure agent surface a host imports: the model router, permission modes,
  trace, Buffy's consolidator, the sponsor slot, lanes and disclosures, the
  free tier, jobs, the rail, the prompt profiles, the ensemble judge, the
  Telegram bridge and the absorption gate.
- **Buffy is the manager.** `CEO → Buffy → Worker Sessions`: Buffy consolidates
  every open row into one ordered plan, fans a critical turn out across lanes
  (`planEnsemble`), and closes a session only through **VerifyBeforeClose** —
  goldens, Rust compile, declarations, **zero primitive-block fallbacks**,
  **zero downscales**.
- **The rail is one grouping everywhere.** `RAIL_GROUPS` is
  `pinned → projects → active → sessions → telegram`; a session lands in
  exactly one group, and a `kind: "telegram"` session is the bot's before
  anything else.
- **The bot's two transports share one pure half.** `@avanteenginebot` is
  `teloxide` long-polling (desktop) and the site's webhook (Node), both reading
  the same command set, 4,000-char chunking, secret check, fail-closed
  allowlist and `tg:<chatId>` session key. Secrets come from
  `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` and
  `TELEGRAM_ALLOWED_CHAT_IDS` only — never a committed file or log.

## Absorption

- **Four stages, in order:** `inspect → license → distill → verify`. Only
  permissive licences are absorbed (MIT, Apache-2.0, BSD, ISC, CC0); anything
  else is a refusal, not a review. Every absorbed module records source, kind,
  licence, upstream URL and full commit SHA, and appends its line to
  `THIRD_PARTY_NOTICES.md`.
- **Port, don't vendor.** Compute-heavy paths become idiomatic Rust with typed
  bindings; UI and media patterns become `@avante/ui-rune`, `@avante/render`,
  `@avante/media-compute` or site modules. Framework lock-in is discarded at
  the `distill` stage.

## Sync

- **Consumers pin, they do not vendor.** `shycodelix-site`, `clipfarm` and
  `avanteesports` each pin this repository its own way; `npm run sync` speaks
  all three languages and re-reads every write. The one exception is the
  site's `packages/avante-engine/src/agent.js`, a hand-kept copy of the agent
  half, held to parity by value.
- **Push order is upstream first.** `avante` moves, then the consumers it
  dispatched; every push fetches and merges first and never forces.
- **The guards that never move:** sponsors live only in the AI CLI / Buffy
  stream; PSX low-poly only in the Open World pause settings (off by default);
  8-bit only in the desktop's System Settings (off by default); no graphical
  asset is ever scaled below native.
