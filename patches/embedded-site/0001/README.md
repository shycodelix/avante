# 0001 — Carry the engine, the memory and the ledger offline

Consumer: `shycodelix/shycodelix-site` at **`d97795f`**. Patch: `packages-avante-embedded.patch`.
Files: `packages/avante-embedded/docs/AVA_MEMORY.md`, `packages/avante-embedded/docs/ENGINE_CONTRACT.md`, `packages/avante-embedded/docs/ROADMAP_LEDGER.md`, `packages/avante-embedded/embedded.manifest.json`, `packages/avante-embedded/package.json`, `packages/avante-embedded/src/ai-cli.js`, `packages/avante-embedded/src/app.js`, `packages/avante-embedded/src/assets.js`, `packages/avante-embedded/src/async-io.js`, `packages/avante-embedded/src/core.js`, `packages/avante-embedded/src/engine.js`, `packages/avante-embedded/src/facade.js`, `packages/avante-embedded/src/index.js`, `packages/avante-embedded/src/integrations.js`, `packages/avante-embedded/src/intents.js`, `packages/avante-embedded/src/media-compute.js`, `packages/avante-embedded/src/model.js`, `packages/avante-embedded/src/physics-input.js`, `packages/avante-embedded/src/plugins/context-compressor.js`, `packages/avante-embedded/src/plugins/degeneration-guard.js`, `packages/avante-embedded/src/plugins/dsh-awake.js`, `packages/avante-embedded/src/plugins/index.js`, `packages/avante-embedded/src/plugins/rea.js`, `packages/avante-embedded/src/plugins/reasoning-effort-router.js`, `packages/avante-embedded/src/plugins/system-prompt-rewriter.js`, `packages/avante-embedded/src/plugins/tool-call-leak-guard.js`, `packages/avante-embedded/src/policy.js`, `packages/avante-embedded/src/procgen.js`, `packages/avante-embedded/src/render.js`, `packages/avante-embedded/src/sim.js`, `packages/avante-embedded/src/skills.js`, `packages/avante-embedded/src/ui-rune.js`, `packages/avante-embedded/src/web.js`, `packages/avante-embedded/src/worker-host.js`, `packages/avante-embedded/src/worker.js`, `scripts/check-embedded.mjs`.

`packages/avante-embedded/` is a full copy of the engine SDK at a pinned commit,
with `AVA_MEMORY.md`, `ENGINE_CONTRACT.md` and `ROADMAP_LEDGER.md` in its
`docs/`. A build reads this copy and never fetches `shycodelix/avante`, so the
consumer still builds and still answers when the engine repo is unreachable.

`embedded.manifest.json` records a sha256 for every file, and
`scripts/check-embedded.mjs` fails on a digest that does not match or a copy
that cannot import. Run it in this consumer's CI beside its build.

The gate in this patch set ran in the clone with no network: every digest, an
import of `src/index.js`, and the seven plugins. The build-while-unreachable
half of the proof runs where this repo's toolchain is.

## How this was checked

- `git apply --check` on a clean tree of `d97795f` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
