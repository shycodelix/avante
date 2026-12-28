# Local models and the lane picker

Ava's lane list has a provider type `local`: a model served on the person's own
computer, not in the cloud, with no card and no cloud key. The lane list is
`registry/local-lanes.json`; the pure logic is
`packages/avante-engine-sdk/src/local-lane.js`; the CLI is
`scripts/ava-local.mjs`.

**Unknown on Andy's own PC:** this pass did not check whether Andy's computer
has the GPU or RAM for any of the three setup paths. No local server was
reachable here and no live Qwen4 request was made. The lane, probe, picker,
machine row and routing rules are proved with injected transports.

## Lanes

The lane list mirrors the four names in Andy's screenshot. All four point at
the same local server and model id:

| lane id | name | use hint | effort |
|---|---|---|---|
| `local-qwen4-basalt` | Qwen4 Basalt (local) | fast code | Medium |
| `local-qwen4` | Qwen4 Light (local) | light | Medium |
| `local-qwen4-xhigh` | Qwen4 X-High (local) | reasoning | High |
| `local-qwen4-uncensored` | Qwen4 Uncensored (local) | reasoning | High |

Basalt is first, so it is the default local lane in the lane picker and in
routing. It is the OpenAI-compatible server at `http://127.0.0.1:8091/v1`
with model `Qwen4-35B-A3B` (via llama.cpp/Unsloth GGUF).

Facts already checked for this pass: Qwen4-35B-A3B is Alibaba open weights,
MoE 35B total / 3B active, 1M context, text and image, Apache-2.0. The local
server is OpenAI-compatible at `http://127.0.0.1:8091/v1` with model id
`Qwen4-35B-A3B` and any key text.

## Config keys

Each lane in `registry/local-lanes.json` has these keys:

- `id` — lowercase lane id.
- `name` — the name shown in the picker.
- `type` — must be `local`.
- `baseUrl` — localhost http URL, default `http://127.0.0.1:8091/v1`.
- `model` — model id, default `Qwen4-35B-A3B`.
- `contextLength` — positive number; set it to the server's `--max-context`.
  The lane default is `32768`; the model card says 1M context, but the loaded
  server context is what fits.
- `vision` — `true` or `false`; default `false`.
- `apiKey` — any non-empty text; default `local`. The local server ignores it.
- `hint` — `light`, `reasoning` or `fast code`.
- `effort` — the effort shown on the send row, such as `Medium` or `High`.
- `enabled` — `true` or `false`.

A local lane never needs a card or a cloud key. A non-localhost `baseUrl` is
refused, so the lane cannot quietly become a cloud lane.

## Health probe and fallthrough

The probe is `GET <baseUrl>/models` with a short timeout (1200 ms by default).
A refused connection, a non-2xx answer, a timeout, or a missing model id all
return the same one line: **`local lane off`**. The caller falls through to
the free lanes once. There is no retry loop and no hang: even a transport that
never answers is cut off by the timeout. A pinned model is never silently
replaced; the fallthrough carries `local lane off` separately from the free
lane line.

## Picker, effort, machine and routing

- **Picker:** every lane shows its name, `local` or `cloud` tag, use hint and
  effort. The chosen lane also shows why it was picked. The send row is one
  line, for example `Qwen4 Basalt (local) · local · fast code · Medium`.
- **Never switch silently:** a model Andy pinned either answers as itself or
  is refused with `nothing else was swapped in`.
- **Machine selector:** commands run on `This computer` by default. The honest
  default is "this machine only". A disconnected computer says
  `… is disconnected; commands cannot run there` and the command does not run.
  No Freebuff Desktop computer is connected for Andy right now.
- **Full-access switch:** in the composer, on by default (`AVANTE_FULL_ACCESS=1`
  in `.env.example`; set `AVANTE_FULL_ACCESS=0` to turn it off). While on, the
  status line says so. It reuses the Hermes confirm-tap rule: a destructive
  command needs one confirm tap showing the exact command.
- **Job routing:** light chat and small one-file edits try `fast code` (Basalt)
  first, then `light`, then `reasoning`. Coding and complex work go to the
  coding lanes: `fast code`, then `reasoning`, then `light`.

```
node scripts/ava-local.mjs status
node scripts/ava-local.mjs picker --effort Medium
node scripts/ava-local.mjs route "fix the typo in README.md"
node scripts/ava-local.mjs ask "what is 2+2?" --lane local-qwen4-basalt
```

In `ask`, every word that is not a `--flag` (and is not the value after
`--lane`) is the prompt, in order. A prompt word equal to the `--lane` id is
kept once, repeated prompt words stay, and `--lane` with a missing or next-flag
value prints `usage: ava-local ask "prompt" [--lane id]` and exits 2 before any
probe or model call.

## Setup paths

Source studied: `github.com/StephenLovino/qwen4-local-setup` at commit
`1b3014e56c86deee22ae50f0ade514dd4f0026ac`. It has no LICENSE file at that
commit, so it is recorded as `NOASSERTION` and study only in
`registry/absorb-ledger.json`. No file or script from it was copied.

### 1. llama.cpp with Unsloth GGUF

- Lowest bar; works on 8 GB VRAM or less, AMD, Intel or CPU.
- Use a recent llama.cpp build and Unsloth GGUF quantisations.
- Start with context 32768 and match the lane's `contextLength`.

### 2. NInfer

- NVIDIA RTX 20 series or newer with 12 GB or more VRAM.
- 16 GB: 2-bit weights in VRAM. 24 GB or more: 4-bit. 12 GB needs 32 GB
  system RAM for expert residency.

### 3. Basalt

- RTX 50 series only, with CUDA 13.
- Needs about 22 GB VRAM plus system RAM in total. On a 16 GB card the guide
  used about 12.5 GB VRAM plus 7 GB system RAM; the model pack is about 34 GB.

## Speed numbers

**This pass has no speed target and makes no speed claim.** The numbers below
are the guide's numbers, not measurements here. They come from the guide's card
and tests on an **RTX 5060 Ti 16 GB**:

- about **133 to 240 tokens per second** on that RTX 5060 Ti 16 GB;
- about **30 tokens per second** on 8 GB.

They are not a promise for Andy's PC, which has not been checked.

## Not done / not verified

- No live local server, no live Qwen4 model and no live GPU measurement here.
- If the local health probe fails, the one-line result is `local lane off` and
  the turn falls through to the free cloud lanes without hanging.
- No paid lane, no card path and no cloud key for the local lane.
- Andy's own PC GPU and RAM are unknown.
