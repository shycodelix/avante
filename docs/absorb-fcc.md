# Absorbing Free Claude Code

## What it is

[Free Claude Code](https://github.com/Alishahryar1/free-claude-code) (FCC) is a
local proxy that puts one Anthropic-shaped API in front of many free model
providers. It also speaks OpenAI Chat Completions, OpenAI Responses and Gemini
`generateContent`, lists its models, and can read voice notes with local
Whisper. The engine uses it as one local model router: many free lanes, a
fallback order, a model picker and local model servers, with no paid service.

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

That runs `uv run --project vendor/free-claude-code fcc-server` with
`HOST=127.0.0.1`, `PORT=8082`, `MESSAGING_PLATFORM=none`,
`PROXY_AUTH_ENABLED=false`, the coding fallback order and the keys from the
secret store. The pid file and log are at `~/.avante/fcc/`, outside the repo.

First-time setup:

```sh
# uv, then the Python 3.14.10 environment FCC pins
uv sync --project vendor/free-claude-code
# local Whisper for voice notes
uv sync --project vendor/free-claude-code --extra voice_local
```

FCC requires Python **3.14.10** exactly. A machine without it cannot start the
router; the engine reports one plain line and turns continue without a model.

Other commands:

```sh
node scripts/ava-fcc.mjs status      # up or down, one line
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
   sends a turn. The fallback order is data in `registry/fcc.json`: GLM first
   for coding, DeepSeek V4.1 Flash 1214 first for quick fixes with 1017 as the
   fallback, GPT 6 Luna as the rescue, Muse Ember last. The turn report names
   the model the router named in its reply, not the model the engine asked for.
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
   `avante_voice_worker.py`, which uses FCC's local Whisper on CPU. Read only:
   the bot's send path is not changed.

## What waits

- **FCC browser sessions** wait: they need a desktop profile and a sign-in, and
  the engine's own browser path already covers Ava's browsing.
- **FCC Admin UI pages** wait: the engine has its own picker and status lines,
  and the admin pages are not needed to route a turn.
- **Discord** waits: the bot is on Telegram, and `MESSAGING_PLATFORM=none`
  keeps FCC from opening a second bot.
- **FCC token-saving plugins** wait: they change prompt shape, and the engine's
  own compaction and lanes already own that job.

## Speed

There is no speed target for this piece. The only timing number is the one the
picker test measures on the machine that runs it. No before/after speed claim
is made.

## Proof

`scripts/test-fcc.mjs` holds these properties:

- a down provider falls back in the set order and never loops;
- no key value appears in a log, prompt, result or error;
- a missing key gives a plain line and the turn carries on;
- the model the report names is the model the router used;
- an unstarted router never blocks a turn;
- the balanced preset and the vendor licence header are never changed.

The live router and live Whisper are **not** proven on a machine without `uv`
and Python 3.14.10. The tests use a fake transport and report that limit.
