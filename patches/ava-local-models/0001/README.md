# ava-local-models 0001 — R-120

Local model lanes and a real lane picker for Ava's desktop chat.

- Base: `a28e46a1` (master after R-119).
- Feature commit: `a71546b1`.
- Apply: `git apply 0001/0001-ava-local-models.patch` (15 files, +413 / −133).
- Ledger row: R-120. Roadmap entry: R-120.

## What it adds

- **Four local lanes** in `registry/local-lanes.json` and
  `packages/avante-engine-sdk/src/local-lane.js`: Qwen4 Light, Qwen4 X-High,
  Qwen4 Uncensored and Qwen4 Basalt. All are `type: "local"` at
  `http://127.0.0.1:8091/v1`, model `Qwen4-35B-A3B`, context `32768`, vision
  off, any key text. No card and no cloud key.
- **Probe:** `GET <baseUrl>/models`. A refused, failed, timed-out or
  missing-model probe gives one line `local lane off` and falls through to the
  free lanes once. Health returns the same one line when every lane is off.
  No hang and no retry loop.
- **Picker:** every lane shows name, local/cloud, use hint and effort. The
  chosen lane shows why it was picked. Basalt is the default selected lane in
  the CLI to match the check mark in Andy's screenshot. A pinned model is never
  silently swapped.
- **Machine selector:** `machineSelector()` defaults to `this machine only`.
  A disconnected machine says so and `runOnMachine()` does not run the
  command.
- **Composer Full Access switch:** `fullAccessSwitch()` in `full-access.js`,
  off by default, with the status line while on; `desktopView()` carries it in
  `fullAccess`, `composer.fullAccess` and the status bar. It reuses the Hermes
  one-confirm-tap rule.
- **Job routing:** light chat and small one-file edits go to the light lane;
  coding and complex work go to `fast code`, then `reasoning`.
- **Docs:** `docs/ava-local-models.md` replaces `docs/ava-local-lane.md` with
  the three setup paths, VRAM needs, config keys and the guide's speed
  numbers labelled as the guide's numbers.

## Proof

- `node --test scripts/test-ava-local.mjs` — 15/15.
- Focused run with desktop, Hermes-pass and policy suites — 43/43.
- `npm run typecheck` — 0.
- `npm run check:guards` — pass.
- Patch applies cleanly to base `a28e46a1` (`git apply --check` 0).

## Invariants proved

- A failed probe gives one line `local lane off`, with no hang and no loop.
- A local lane never requires a cloud key or a card.
- The picker never runs a lane Andy did not pick.
- The full-access switch is off unless explicitly set.
- A disconnected machine is never reported as connected.

## Limits

- No live local server, no live Qwen4 request and no GPU measurement here.
- The guide's numbers (about 133–240 tok/s on an RTX 5060 Ti 16 GB, about
  30 tok/s on 8 GB) are the guide's numbers, not ours.
- It is unknown whether Andy's own PC has the GPU or RAM for llama.cpp, NInfer
  or Basalt.
- No speed target and no speed claim. No paid lane and no card.
