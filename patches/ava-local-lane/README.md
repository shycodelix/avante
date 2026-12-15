# ava-local-lane

Piece 5: local model lane and model picker.

Base: `096afcc`. Code commit: `72279f6`.
Apply: `git apply 0001/0001-ava-local-lane.patch` (10 files, +975 / −5).
Ledger row 50 lives in the same commit.

## What it adds

- `registry/local-lanes.json` and `packages/avante-engine-sdk/src/local-lane.js`
  — provider type `local`, base URL default `http://127.0.0.1:8091/v1`, model
  `Qwen4-35B-A3B`, context 32768, vision false, any API key text, no card or
  cloud key, runs on the person's own computer.
- Health probe `GET /v1/models` with a bounded timeout: on failure the line is
  `local lane off` and the call falls through to free lanes at once, one try,
  never hangs even against a stuck transport.
- Model picker entries (name, `local` tag, use hint light/reasoning/fast code,
  effort `Medium` on the send row), Ava lane picker line (name, local/cloud,
  why), pinned model never silently swapped, machine chip row (`This computer`
  and other machines; disconnected says so and `runOnMachine` refuses), job
  routing light chat/small edits → light lane, coding/complex → coding lanes.
- `scripts/ava-local.mjs` CLI (`status`, `picker`, `route`, `ask`) and
  `scripts/test-ava-local.mjs` (11 proofs).
- `docs/ava-local-lane.md` — the three setup paths (llama.cpp with Unsloth
  GGUF, NInfer, Basalt) with VRAM needs and the guide's numbers quoted only as
  the guide's numbers measured on its RTX 5060 Ti 16 GB; weights
  Qwen4-35B-A3B Apache-2.0 as stated in the guide; plainly untested on Shy's
  PC. Source `StephenLovino/qwen4-local-setup` at `1b3014e5` has no LICENSE
  file (404), recorded NOASSERTION and study-only; nothing copied.

## Invariants proved

- The local lane never hangs offline: probe timeout bounded, `local lane off`,
  fallthrough once.
- A local lane never needs a card or cloud key.
- A pinned model is either answered as itself or refused, never swapped.

## Limits

Untested on Shy's PC: no local server or GPU was reachable here. No paid lane,
no card path. Lines: +975 / −5; new modules and docs, no old code safe to
delete, cannot halve without dropping required picker/probe/routing behaviour.
