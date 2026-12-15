# The local model lane and the picker (piece 5)

Ava's lane list now has a provider type `local`: a model served on the
person's own computer, not in the cloud, with no card and no cloud key. The
lane config lives in `registry/local-lanes.json`; the logic lives in
`packages/avante-engine-sdk/src/local-lane.js` and the CLI in
`scripts/ava-local.mjs`.

**Plainly: the local lane is untested on Shy's PC.** No local server was
reachable while this was written and no live Qwen4 request was made here.
What is proved is the config validation, the probe timeout and fallthrough,
the request body, the picker lines and the machine chip row, by
`scripts/test-ava-local.mjs` with injected transports.

## The lane

- Provider type: `type: "local"`.
- Base URL: `http://127.0.0.1:8091/v1` (default).
- Model id: `Qwen4-35B-A3B`.
- Context length: `32768` — set the server's `--max-context` and the lane's
  `contextLength` to the same number.
- Vision: `false`.
- API key: any text (`local` by default). The local server does not check it;
  a local model never needs a card or a cloud key.
- Runs on the person's own computer, not in the cloud. A cloud outage does
  not take it down and a local outage is never billed.

### Health probe and fallthrough

The probe is `GET <baseUrl>/models` with a short timeout (1200 ms by default),
wrapped so even a server that accepts the connection and never answers is cut
off. When the probe fails (refused, non-2xx, timeout, or the configured model
is not listed) the line is exactly **`local lane off`** and the caller falls
through to the free cloud lanes at once — one call, no retry loop, no hang.
When a pinned local lane is off, the pinned model is never silently replaced:
the fallthrough carries `local lane off` and the free-lane line separately.

## Model picker, lane picker, machine chips, routing

- **Model picker entries** show the name, a `local` tag, a short use hint
  (`light`, `reasoning` or `fast code`) and the effort on the send row, for
  example: `Qwen4 35B A3B (local) · local · light · Medium`.
- **Ava lane picker** shows the lane name, whether it is `local` or `cloud`,
  and why it was picked (`why: …`).
- **Never silently switch** a model the person picked: a pinned id either
  answers as itself or is refused with `nothing else was swapped in`.
- **Machine chip row** shows `This computer` and any other computers. A
  disconnected machine says `… — disconnected; commands cannot run there` and
  `runOnMachine` refuses without calling the command.
- **Job routing** follows the preset order: light chat and small one-file
  edits go to the `light` lane; coding and complex work go to the coding lanes
  (`fast code`, then `reasoning`).

```
node scripts/ava-local.mjs status
node scripts/ava-local.mjs picker --effort Medium
node scripts/ava-local.mjs route "fix the typo in README.md"
node scripts/ava-local.mjs ask "what is 2+2?" --lane local-qwen4
```

## Setup paths (from the guide, with its VRAM notes)

Source studied: `github.com/StephenLovino/qwen4-local-setup` at commit
`1b3014e56c86deee22ae50f0ade514dd4f0026ac`. It has **no LICENSE file** at
that commit (GitHub licence API returns 404), so it is recorded as
`NOASSERTION` and **study only** in `registry/absorb-ledger.json`; no file or
code from it was copied. Weights: **Qwen4-35B-A3B, Apache-2.0** as stated in
the guide. The speed numbers below are **the guide's own numbers, measured by
the guide's author on an RTX 5060 Ti 16 GB (31 GB RAM)** — they are not
measurements here and not a promise for any other card.

### 1. llama.cpp with Unsloth GGUF (8 GB VRAM or less, AMD, Intel or CPU)

- Use a recent llama.cpp build (the guide's build is `b12977+`) and Unsloth
  GGUF quantisations.
- Guide sizes: `UD-IQ2_XXS` 11.9 GB (first file), `UD-IQ3_XXS` 17.2 GB,
  `UD-Q4_K_XL` 24.7 GB.
- Start with context 32768 and match the lane's `contextLength`.
- The guide's numbers on its RTX 5060 Ti 16 GB: the real RTX 5060 8 GB path
  ran at roughly **~30 tok/s**, and speculative decoding was off at 8 GB.

### 2. NInfer (RTX 20+ with 12 GB+ VRAM)

- 16 GB: 2-bit all in VRAM; 24 GB+: 4-bit; 12 GB needs 32 GB system RAM for
  expert residency.
- The guide's numbers on its RTX 5060 Ti 16 GB: 2-bit all VRAM roughly
  **~240 tok/s code** and **~130–150 tok/s prose**; a 12 GB simulated profile
  roughly **~70 tok/s**; an 8 GB simulated profile roughly **~25–30 tok/s**.

### 3. Basalt (RTX 50 only, CUDA 13)

- Needs about 22 GB VRAM+RAM in total; on a 16 GB card the guide used about
  12.5 GB VRAM plus 7 GB system RAM; model pack about 34 GB.
- The guide's numbers on its RTX 5060 Ti 16 GB: Basalt 0.7.3 4-bit roughly
  **~275–296 tok/s code**, **~116–128 tok/s prose**, about **~9,300 tok/s**
  reading a 23K prompt, and about **~11 s** to first word after a 93K prompt.

(Path D in the guide, Strata, is noted there too; the three setup paths wired
here are llama.cpp, NInfer and Basalt.)

The guide configures Hermes under `providers.local-qwen4` with
`base_url: http://127.0.0.1:8091/v1`, `model: Qwen4-35B-A3B` and
`context_length` matching the server `--max-context`; this lane mirrors that
shape in `registry/local-lanes.json`.

## Not done / not verified

- No live local server, no live Qwen4 model, no live GPU measurement here.
- No card path, no paid lane, no cloud key for the local lane; it stays
  localhost-only and refuses a non-localhost `baseUrl`.
