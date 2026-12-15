# 0001 — image generation and editing, full size, free lanes only

Item 11. Commit `db6634a` on `freebuff/ava-parity` (base `5e3a9ca`).
Ledger row R-099. Patch: `0001-images.patch` (+2,130 / −1 over 12 files).

## Outcome

Ava makes and edits PNG images on the engine's own storage, with no paid
service, no key and no card: an offline MIT procedural lane (`engine`) and a
local OpenAI-compatible lane on `127.0.0.1` when one is listening. Every image
keeps the exact full size it was made at; a crop is the only op that changes
dimensions and `resize`/`scale` are refused by name.

## What changed

- `packages/avante-engine-sdk/src/images.js`: procedural painter from prompt +
  seed, pure-JS PNG encoder (stored deflate) and decoder (stored, fixed and
  dynamic inflate; 8-bit gray/RGB/gray+alpha/RGBA), full-size edit ops, local
  lane probe (250 ms) and generation, free-lane guard, `imageCommand()`.
- `scripts/lib/image-store.mjs`, `scripts/ava-image.mjs`: append-only store
  outside the repo (`~/.avante/images`), revision files never overwritten,
  redacted prompt, card refusal, `check` guard.
- `scripts/test-ava-image.mjs`: PNG round-trip, determinism, full-size edits,
  free lanes only, revisions, no secret/card, CLI check.
- `docs/ava-images.md`, types, shim, exports, scripts and `test-parts` wiring.

## Speed target

None. No speed target and no timing claim; only pixel sizes, file sizes and
revision numbers are printed. The change cannot be halved: the module is one
free lane, one PNG codec, the edit set and the storage contract.

## Invariants and tests

1. PNG round-trip is lossless (stored and zlib-compressed filters 0, 1, 2).
2. Generation is deterministic and exact-size; 7 scenes paint every pixel.
3. Full size survives every edit; non-crop ops keep dimensions; crop returns
   the requested region; resize/scale/downscale throw; input not mutated.
4. Revisions are append-only; tampering fails `check()`.
5. Free lanes only: paid/unknown lane and non-local URL refused before fetch;
   local lane used when up, kept at its own full size, falls back in one note.
6. No secret or card: token-shaped prompt redacted; card-shaped prompt refused.

## What is next / decisions

Nothing required to use it: `node scripts/ava-image.mjs generate "<prompt>"`.
The person decides whether to run a local image server (LocalAI or
stable-diffusion.cpp, both MIT, on `127.0.0.1:8080` or set
`AVANTE_IMAGE_LOCAL_URL`); without one the MIT procedural lane is used. The
local lane speaks the OpenAI `/v1/images/generations` shape only and was
tested with a fake transport, not a live server.
