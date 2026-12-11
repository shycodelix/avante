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
  the same command set (`start`, `buffy` — `/ava` is its alias, one table in
  both halves —, `model`, `status`, `improve`, `absorb`, `sync`, `skills`,
  `clear`, `reset`), 4,000-char chunking, secret check, fail-closed
  allowlist, `tg:<chatId>` session key and **750 ms coalesce window**
  (`TELEGRAM_COALESCE_MS` / `COALESCE_MS`): messages posted faster than the
  window read as one prompt, because Telegram splits a long paste into several
  updates. Commands are never coalesced; only prompts wait. Secrets come from
  `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` and
  `TELEGRAM_ALLOWED_CHAT_IDS` only — never a committed file or log.
- **The skill router is a table, and `/skills` reads it.** `SKILL_ROUTES`
  maps intent to skills and gates — 3D/shaders/open-world, Rust/WASM core,
  desktop/web UI, video/audio, absorption — and `resolveSkillRoute` picks by
  the keywords a prompt already uses, so a scheduled heartbeat auto-loads the
  same skills the answer names. A prompt that matches nothing is plain, not
  gapped.
- **The lane table is balance-gated.** The OpenRouter pool in the site's
  `lib/llm/router.js` is a $0 free open-weight tier (`nvidia/nemotron-*:free`,
  `google/gemma-4-31b-it:free`, `recursive/flint-v1.1:free`,
  `openrouter/free`, the llama/qwen/deepseek/mistral free lanes, plus the
  direct `GROQ_API_KEY` / `GEMINI_API_KEY` / `CEREBRAS_API_KEY` lanes) and a
  paid best-value open-weight tier (`z-ai/glm-5.3-flash`,
  `minimax/minimax-m3.1-flash`, `deepseek/deepseek-v4.1-flash-1017`, and the
  existing glm-5.4 / ergo / kimi-pro lanes). The paid tier is asked only when
  `AVANTE_PAID_LANES_ENABLED=true` and `GET
  https://openrouter.ai/api/v1/key` reports `limit_remaining` above
  `AVANTE_MIN_CREDIT_RESERVE_USD` (default `0.25`), cached 60 s per key; an
  HTTP 402/403 from a paid lane drops the tier for the rest of that request.
  A missing key, a failed credit check or a null cap all read as locked —
  **no spend is the default, never the opt-in.**
- **A prompt's answer is a lane's answer, or a diagnostic.** The webhook asks
  the multi-lane router first (`/api/chat`) and falls back to the shell's keyed
  lane; a persona fallback or zero hops is never presented as a model answer,
  and every failure names its cause and the env var that fixes it. The
  provider-resolved `route.id` is what `/model` reports.
- **The lane that answered last is asked first next turn.** `orderPool` takes a
  sticky lane id (the circuit's `lastOk`) and promotes it within its own tier:
  the model that picked up request 1 picks up request 50. A lane that is
  cooling, pinned away or absent falls through to the plain rotation.
- **The bridge plans mutations; it never performs them.** `/absorb` and
  `/improve` hand back the stage plan and the refusal rules — a serverless
  webhook holds no checkout and no toolchain. The
  `Inspect → Branch → Apply → VerifyBeforeClose → Commit → Push` pipeline runs
  where git and the toolchains exist: the **Buffy worker** workflow
  (`.github/workflows/buffy.yml`, `repository_dispatch: buffy`) verifies the
  tree with its own checks, and lands a base64 payload patch only when every
  check is green. The bridge dispatches that session with `GH_DISPATCH_TOKEN`
  (fail closed: no token, no dispatch) and links the run; the summary is the
  report.

## Absorption

- **Four stages, in order:** `inspect → license → distill → verify`. Only
  permissive licences are absorbed (MIT, Apache-2.0, BSD, ISC, CC0); anything
  else is a refusal, not a review. Every absorbed module records source, kind,
  licence, upstream URL and full commit SHA, and appends its line to
  `THIRD_PARTY_NOTICES.md`. The gate lives in both halves — the SDK's
  `ai-cli.js` and `crates/avante-engine/src/absorb.rs` — and a refusal is an
  error on either side, never a warning.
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
