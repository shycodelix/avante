# ava-hermes

Piece 4: absorb Hermes Agent lessons into Ava.

Base: `ecdf2b9` (master). Code commit: `096afcc`.
Apply: `git apply 0001/0001-ava-hermes.patch` (20 files, +2755 / −10).
Ledger rows 47–49 live in the same commit.

## What it adds

- `packages/avante-engine-sdk/src/ava-agent.js` — real agent loop: model
  call, tool call, tool result, configurable turn cap (default 60), fallback
  model once on 429/5xx, context compression through `compaction.js`, plain
  stop summary on every exit.
- `packages/avante-engine-sdk/src/telegram-turn.js` — Hermes-style Telegram
  turn: one status bubble edited in place (`Working — 5 min — iteration
  18/60`) with a status-key → message-id map; one bubble per tool call with a
  human intent line; final answer streamed by editing one bubble; 20 calls per
  5 s limiter; silent tool bubbles/status edits; user message pinned and
  unpinned in `finally` even on error; cap configurable; summary always posted.
- `packages/avante-engine-sdk/src/full-access.js` — Full Access mode off by
  default, status line while on, shell/files/processes/browser/packages, one
  short confirm tap for destructive commands showing the exact command (single
  use), four safety stops (malware, non-owned systems, weapons, spending).
- `packages/avante-engine-sdk/src/ava-python-browser.js` +
  `scripts/ava-cdp-worker.mjs` + `scripts/ava-python-browser.mjs` — browser
  tool running model-written Python over CDP in a separate worker process with
  helpers `goto`, `click`, `fill`, `js`, `screenshot`, `state` kept across
  calls; timeout, no hang.
- `packages/avante-engine-sdk/src/ava-secrets.js` +
  `scripts/lib/ava-chat-secrets.mjs` — chat secret store outside chat and repo,
  resolve at use time, scrub from bubbles/logs/history.
- `packages/avante-engine-sdk/src/ava-learning.js` + `scripts/ava-learn.mjs` —
  session search, learned skill from a finished task, periodic memory nudge.
- `scripts/ava-agent.mjs` — CLI wiring the loop to FCC free lanes and tools.
- `docs/ava-hermes.md`, ledger rows 47–49 (`NousResearch/hermes-agent`,
  `ada682/hermes-telegram-userbot`, `browser-use/browser-harness`), 22 proofs
  in `scripts/test-ava-hermes.mjs`.

## Skipped because it already exists on master

Tool-call cards and approval inbox (`panel.js`), Telegram commands/chunking/
coalesce/allowlist (`ai-cli.js`), the Playwright browser worker
(`ava-browse*`), compaction (`compaction.js`), safety stops (`ava-stops.js`),
secret store patterns (`apps.js`), memory/knowledge/skills (`recall.js`,
`knowledge/LESSONS.md`, `registry/skills.json`). No upstream code was copied;
licences and commits are recorded in the ledger and credited in docs/code.

## Invariants proved

- The status bubble is one message id.
- The pin is removed even when the turn throws.
- No secret reaches a chat bubble, log line or history turn.
- The last iteration always posts a summary (done, cap, error).

## Limits

No live Telegram token or chat, no live browser or Python run here; transport
and CDP are injected and tested with fakes. No speed target; no before/after
claim. Lines: +2755 / −10 (new surfaces; no old code was safe to delete, so
the work cannot be halved without dropping required behaviour).
