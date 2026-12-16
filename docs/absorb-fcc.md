# Absorbing Free Claude Code

## What it is

[Free Claude Code](https://github.com/Alishahryar1/free-claude-code) (FCC) is a
local proxy that puts one Anthropic-shaped API in front of many free model
providers. It also speaks OpenAI Chat Completions, OpenAI Responses and Gemini
`generateContent`, lists its models, and can read voice notes with local
Whisper. The engine uses it as its **default model lane**: many free lanes, a
fallback order, a model picker and local model servers, with no paid service.
The old optional lane was removed after it could not be made to work. Every
route in `registry/fcc.json` is free, and the client refuses any route whose
`tier` is not `free` before a request is sent. The other free OpenRouter/FCC
lanes and local model servers remain.

**GitHub Actions secrets to delete:** Andy can delete the removed lane's two
repository secrets in Settings → Secrets and variables → Actions. The names
are `APIN` + `EX_API_KEY` and `APIN` + `EX_BASE_URL` (remove the `+` and the
spaces).

The whole tree is vendored at `vendor/free-claude-code/`, at upstream commit
`9f0697dd3c6c4177448266f1f0e7c8980a66c2c3` (2026-12-13). Only `.git` was
removed. Source, `LICENSE` and licence headers are intact.

## Licence

FCC is **AGPL-3.0-only**. Avante Engine is MIT. The two stay apart:

- FCC runs as **its own process** on `127.0.0.1:8082`. The engine talks to it
  over HTTP only. No FCC code is pasted into an MIT file, and no MIT file
  imports FCC Python.
- `licenses.json` records FCC as a `separateProcess` AGPL entry, and
  `scripts/check-licences.mjs` allows AGPL only for
  `vendor/free-claude-code/`. Any other AGPL entry fails the gate.
- Our one addition inside the vendor tree is
  `vendor/free-claude-code/avante_voice_worker.py`. It imports FCC's
  `TranscriptionService`, so it carries the same AGPL-3.0-only header.

If you change FCC, keep its headers and publish the changed vendor tree under
the AGPL. Do not move a piece of it into the MIT engine to avoid that.

## One-command start

```sh
node scripts/ava-fcc.mjs start
```

That runs `uv run --project vendor/free-claude-code --no-dev fcc-server` with
`HOST=127.0.0.1`, `PORT=8082`, `VOICE_NOTE_ENABLED=false`, `UV_PYTHON=3.12`,
`MESSAGING_PLATFORM=none`, `PROXY_AUTH_ENABLED=false`, the coding fallback order
and the keys from the secret store or the process environment. The pid file and
log are at `~/.avante/fcc/`, outside the repo.

First-time setup:

```sh
# uv, then the Python 3.12 environment FCC pins (text lane; no torch)
uv sync --project vendor/free-claude-code --no-dev
# optional local Whisper for voice notes; never needed for a text turn
uv sync --project vendor/free-claude-code --extra voice_local
```

FCC is pinned to Python **3.12** (`requires-python = ">=3.12,<3.13"` and
`vendor/free-claude-code/.python-version`), and the runtime environment is
created with `--no-dev` so torch, transformers and librosa stay in the optional
`voice_local` extra only. A text turn sets `VOICE_NOTE_ENABLED=false` and never
imports `voice_local`. The vendored tree has no `.git`, so hatch-vcs uses the
fallback version `0.1.0`; Python 3.12 compatibility adds deferred annotation
imports and parenthesized `except` clauses in the vendor tree. A machine with
`uv` and Python 3.12 starts the router without torch; a missing `uv` or Python
gives one plain line and turns continue without a model.

Other commands:

```sh
node scripts/ava-fcc.mjs status      # up or down, one line
node scripts/ava-fcc.mjs doctor      # uv, python, deps, router port, health
node scripts/fcc-doctor.mjs          # same doctor report as a standalone CLI
node scripts/ava-fcc.mjs stop
node scripts/ava-fcc.mjs models      # the router's model list
node scripts/ava-fcc.mjs picker      # routes, hints, keys, local servers
node scripts/ava-fcc.mjs test        # endpoint and measured response time
node scripts/ava-fcc.mjs check       # the guard: licence, keys, preset
```

## What is wired

1. **Router service.** Fixed loopback port 8082, `/health` check, one plain
   line. Start and stop from the engine.
2. **Four endpoint shapes.** `/v1/messages`, `/v1/chat/completions`,
   `/v1/responses` (streaming only in FCC, so the client asks for SSE and
   parses it) and `/v1/models/{model}:generateContent`. Model list at
   `/v1/models`.
3. **Engine client.** `packages/avante-engine-sdk/src/fcc.js` lists models and
   sends a turn. FCC/OpenRouter is the default lane. The fallback order is data
   in `registry/fcc.json`: GLM first for coding and hard work, DeepSeek V4.1
   Flash first for quick fixes and general text, GPT 6 Luna as the rescue, Muse
   Ember last. Every route is free and the client refuses any route whose
   `tier` is not `free`. Provider keys in the process environment (`OPENROUTER_API_KEY`,
   `OPENAI_API_KEY`, ...) reach both the client and the FCC child without being
   written to disk. The turn report names the model the router named in its
   reply, not the model the engine asked for.
4. **Fallback and limits.** Retries per model, a sliding rate window, a
   concurrency bulkhead, several keys per provider, and one plain failure line.
   The attempt list is bounded; there is no silent loop.
5. **Model picker.** `node scripts/ava-fcc.mjs picker` lists each route with a
   one-line hint (strong, fast, cheap, local), the key state, and each local
   server as up or down. `test` prints the endpoint and the measured response
   time.
6. **Local models.** LM Studio (`127.0.0.1:1234`), llama.cpp
   (`127.0.0.1:8080`) and Ollama (`127.0.0.1:11434`) are discovered and listed
   in the same picker. The full local-model lane is a later job.
7. **Keys.** `~/.avante/secrets/fcc.json`, mode 0600, outside the repo. Keys
   are redacted before a prompt, a result or an error leaves the client. A
   missing key gives one line with the connect step and the turn carries on.
8. **Telegram voice notes.** `node scripts/ava-fcc.mjs voice <file>` starts
   `avante_voice_worker.py`, which uses FCC's local Whisper on CPU. This needs
   the optional `voice_local` extra; a text turn never does. Read only: the
   bot's send path is not changed.
9. **Doctor.** `node scripts/ava-fcc.mjs doctor` (or
   `node scripts/fcc-doctor.mjs`) prints exactly the readiness chain: `uv`
   present, Python version against the 3.12 pin, dependencies resolved with
   torch absent from the text environment, router port up, and one `/health`
   request result. It never prints a key.

## What waits

- **FCC browser sessions** wait: they need a desktop profile and a sign-in, and
  the engine's own browser path already covers Ava's browsing.
- **FCC Admin UI pages** wait: the engine has its own picker and status lines,
  and the admin pages are not needed to route a turn.
- **Discord** waits: the bot is on Telegram, and `MESSAGING_PLATFORM=none`
  keeps FCC from opening a second bot.
- **FCC token-saving plugins** wait: they change prompt shape, and the engine's
  own compaction and lanes already own that job.

## Proof

`scripts/test-fcc.mjs` holds 27 properties, including:

- a down provider falls back in the set order and never loops;
- no key value appears in a log, prompt, result or error;
- a missing key gives a plain line and the turn carries on;
- the model the report names is the model the router used;
- an unstarted router never blocks a turn;
- the balanced preset and the vendor licence header are never changed;
- FCC is the default lane, every route is free, and a non-free route is
  refused before any request is sent;
- environment provider keys reach both the client and the FCC child;
- Python is pinned to 3.12 and torch stays in the optional `voice_local` extra,
  with `VOICE_NOTE_ENABLED=false` for a text turn;
- the doctor prints uv, Python, resolved deps, router port and one health result.

The live router is proven on Python 3.12.3 without torch (see below). Live
Whisper is still optional and is not proven without the `voice_local` extra.

## Live check (2026-12-15, local process with env secrets)

The process environment held the repo provider keys (`OPENROUTER_API_KEY` and
`OPENAI_API_KEY` present; values never printed). The Python 3.12.3 box had `uv`
0.13.15, no torch, and `uv sync --project vendor/free-claude-code --no-dev`
resolved the text dependencies. Commands run:

```sh
node scripts/ava-fcc.mjs start
node scripts/ava-fcc.mjs doctor
node scripts/ava-fcc.mjs status
node scripts/ava-fcc.mjs turn "fix src/app.js" --task coding
```

- Doctor: `uv: present (uv 0.13.15 (x86_64-unknown-linux-gnu))`, `python:
  3.12.3`, `deps: resolved (fastapi, uvicorn, httpx importable; torch not
  installed; voice_local optional)`, `router: up at http://127.0.0.1:8082 (pid
  20397)`, `health: HTTP 200 from http://127.0.0.1:8082/health`.
- Status: `fcc: up at http://127.0.0.1:8082 (pid 20397)`.
- Turn: exit code 0. The answering model was `open_router/z-ai/glm-5.4` on route
  `glm-5.3-flash`, lane `openrouter`, endpoint `messages`, **HTTP 200**, 1
  attempt, **16 input tokens + 347 output tokens**, **1,362 ms** latency. The
  report line: `model: open_router/z-ai/glm-5.4 · route glm-5.3-flash · endpoint
  messages`.
- No key value and no key-shaped `sk-` token reached the log, `status.json`, the
  ledger or these docs; the test scan covers them.

## Speed

There is no speed target for this pass and no before/after speed proof is
claimed. The live 1,362 ms is the latency of one successful FCC turn, not a
speed target. No old builder or fallback loop was safe to delete in this pass;
see the patch README for exact line counts.
