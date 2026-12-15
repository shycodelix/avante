# fcc-default-lane/0001 — FCC default lane, Python 3.12/no-torch router, doctor

Base SHA: `c74a81e63dfde79dd6559245dfce73aaaf700c24`
Head SHA: `8876a8d7d082c38d7af122b398e528482f2836b6`

This patch set makes Free Claude Code (FCC) the default model lane and parks
APINEX as an optional lane, off by default, while keeping its `free/`-only
guard and 402 evidence. It also makes the FCC router start on Python 3.12
without torch, adds the doctor command, passes environment provider keys to the
client and the FCC child, and records the live FCC turn.

Apply from a clean checkout at the base SHA:

```sh
git apply patches/fcc-default-lane/0001/0001-fcc-default-lane.patch
```

The patch changes 488 files, adds 1553 lines and removes 948 lines:

- non-vendor files: 19 files, 627 lines added / 96 removed;
- vendor tree: 469 files, 926 added / 852 removed;
  - `vendor/free-claude-code/src`: 464 files, 501 added / 37 removed
    (Python 3.12 deferred-annotation imports and parenthesized `except`
    clauses, `TypeIs` from `typing_extensions`);
  - `vendor/free-claude-code/uv.lock`: 414 added / 810 removed (regenerated
    for Python 3.12);
  - project config/docs: `pyproject.toml`, `.python-version`, README and
    CONTRIBUTING version references.

No workflow file is in this patch. The live turn ran in a local process that
already had the repo provider keys in its environment (`OPENROUTER_API_KEY` and
`OPENAI_API_KEY` present; values never printed). No key or key-shaped token
appears in the log, `status.json`, the ledger, the docs or this README.

## What changed

- **Default lane = FCC; APINEX parked off by default.**
  `registry/fcc.json` sets `apinex.enabled: false` and
  `apinex.enableEnv: "APINEX_ENABLED"`. `fccRouteCandidates` filters APINEX
  routes unless enabled; `turn` refuses an APINEX model with `apinex_disabled`
  and no request before opt-in; `apinexStatus` reports parked without probing;
  the picker marks APINEX routes parked. `apinex.enabled: true` or
  `APINEX_ENABLED=1` re-enables the same code and free/-only guard.
- **Python 3.12, no torch for text turns.**
  `vendor/free-claude-code/pyproject.toml` pins `requires-python =
  ">=3.12,<3.13"`, ruff/pyrefly target 3.12, adds a hatch-vcs fallback version
  `0.1.0` because the vendored tree has no `.git` metadata, and keeps torch,
  transformers and librosa in the optional `voice_local` extra. Root and vendor
  `.python-version` pin 3.12. `fccEnv` sets `VOICE_NOTE_ENABLED=false` and
  `UV_PYTHON=3.12`; `startFcc` uses `uv run --project ... --no-dev fcc-server`;
  install command is `uv sync --project vendor/free-claude-code --no-dev`.
  `uv.lock` is regenerated for Python 3.12 and the text environment has no
  torch. Vendor source adds deferred annotations and parenthesized `except`
  clauses for Python 3.12, and imports `TypeIs` from `typing_extensions`.
- **Doctor command.**
  `node scripts/ava-fcc.mjs doctor` and `node scripts/fcc-doctor.mjs` print:
  uv present, Python version, deps resolved (with torch absent from the text
  env), router port up, and one `/health` request result. They never print a
  key.
- **Env provider keys.**
  `createFccClient` reads each provider env var (single key or JSON array) when
  the secret store has no key, and redacts those values like stored keys.
  `fccEnv` already passes process env keys to the FCC child while stripping the
  APINEX key.
- **Docs, status, ledger.**
  `docs/absorb-fcc.md` records the Python 3.12 pin, optional voice extra,
  doctor and live result. `docs/apinex-lane.md` marks APINEX parked with the
  402 evidence and enable flag. `status.json` gains `modelLane` facts from
  `registry/fcc.json` (default `fcc`, APINEX `enabled: false`, `parked: true`,
  last live result). On final master the ledger row is **R-104** because remote
  master already added R-100..R-103 after the base SHA; the code commit
  `8876a8d` originally added the row as R-100.

## Invariants and proofs

- **No key or key-shaped token reaches a log, status.json or ledger.**
  `scripts/test-apinex.mjs` scans `status.json`, `ROADMAP_LEDGER.md`,
  `docs/apinex-lane.md` and `docs/absorb-fcc.md`; the live FCC log was checked
  for key material (0 matches). Env keys are redacted by `fccSecretValues`.
- **A text turn never needs `voice_local`.** `fccEnv` sets
  `VOICE_NOTE_ENABLED=false`; `pyproject.toml` keeps torch only in
  `[project.optional-dependencies].voice_local`; the resolved venv reports
  `torch False`. Property test in `scripts/test-fcc.mjs`.
- **APINEX stays `free/`-only and off by default.** `validateFccConfig` rejects
  non-`free/` APINEX ids; `fccApinexGuard` refuses before any request; default
  `apinex.enabled` is false, default candidates exclude APINEX, parked status
  makes no probe, default turn makes no APINEX request, and opt-in uses the same
  free-only guard. Property tests in `scripts/test-fcc.mjs` and
  `scripts/test-apinex.mjs`.
- **FCC is the default lane.** Default coding candidates are the four FCC
  OpenRouter routes; env keys reach the client and child; the live turn
  answered through the local FCC router.
- **FCC config/licence.** `node scripts/ava-fcc.mjs check` passes: 19 routes,
  3 local servers, AGPL vendor intact, secrets outside the repo.

## Live result (2026-12-15, local process with env secrets)

Commands run on this box (Python 3.12.3, uv 0.13.15, no torch):

```sh
node scripts/ava-fcc.mjs start
node scripts/ava-fcc.mjs doctor
node scripts/ava-fcc.mjs status
node scripts/ava-fcc.mjs turn "fix src/app.js" --task coding
```

Doctor output:

```text
uv: present (uv 0.13.15 (x86_64-unknown-linux-gnu))
python: 3.12.3
deps: resolved (fastapi, uvicorn, httpx importable; torch not installed; voice_local optional)
router: up at http://127.0.0.1:8082 (pid 20397)
health: HTTP 200 from http://127.0.0.1:8082/health
```

Status output:

```text
fcc: up at http://127.0.0.1:8082 (pid 20397)
apinex: parked (off by default); would use free/glm-5.3-flash when enabled; set apinex.enabled or APINEX_ENABLED=1; the turn uses FCC by default
```

Turn result:

- Answering model: `open_router/z-ai/glm-5.4`
- Route: `glm-5.3-flash`, lane `openrouter`, endpoint `messages`
- HTTP status: `200`, attempts: `1`
- Tokens: `16` input + `347` output
- Latency: `1,362 ms`
- Exit code: `0`

## Checks run

- `node --test scripts/test-fcc.mjs scripts/test-apinex.mjs`: 41/41 pass
  (27 FCC + 14 APINEX).
- `npm run check:guards`: pass.
- `npm run typecheck`: pass.
- `node scripts/check-avante.mjs`: pass.
- `node --test scripts/test-bot.mjs scripts/test-ava-autonomy.mjs`: 93/93 pass.
- `node scripts/check-absorb.mjs`: pass (46 ledger rows).
- `node scripts/ava-fcc.mjs check`: pass.
- `node scripts/bot-status.mjs --check`: pass.
- `git apply --check --reverse` on the published patch: pass.

## Speed

There is no speed target for this pass and no before/after speed proof is
claimed. The live 1,362 ms is the latency of one successful FCC turn, not a
speed target.

## Lines deleted

No old source builder, fallback loop or APINEX code was safe to delete:
APINEX stays by requirement, and the vendor compatibility lines are needed for
Python 3.12 to import and start the router. The change cannot be halved without
dropping that vendor compatibility or the parked APINEX lane. Removed lines are
mostly the regenerated `uv.lock` (810) and replaced vendor annotations/syntax
(37 source lines, mostly rewritten in place).

## For Andy to decide

- **APINEX:** keep it parked (current state) or pay the one-time $7 top-up and
  enable it with `apinex.enabled: true` or `APINEX_ENABLED=1`.
- **Provider keys:** FCC uses `OPENROUTER_API_KEY` (and optionally
  `OPENAI_API_KEY`) from the environment or the secret store. No sign-in is
  needed for the FCC text lane.
- **Voice notes:** optional only; install `uv sync --project
  vendor/free-claude-code --extra voice_local` if voice transcription is wanted.
