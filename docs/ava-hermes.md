# Ava — Hermes lessons (piece 4)

What was taken from the Hermes family, what was already here, and how each
behaviour is proved. No upstream code was copied into the MIT tree; the
patterns were studied and rewritten as engine code, with credit kept in the
source notes.

Sources (pinned in `registry/absorb-ledger.json` and `docs/ABSORB-LEDGER.md`):

- **NousResearch/hermes-agent** (Nous Research, MIT, commit `f40cda1702fd`) —
  agent loop, fallback model, context compression, learning loop, command
  approval, full-access idea.
- **ada682/hermes-telegram-userbot** (MIT, commit `6d0114d08a43`) — streaming
  bubbles, one bubble per tool call, in-place working status bubble
  (`Working — N min — iteration X/cap`), pin/unpin, per-chat state.
- **browser-use/browser-harness** (MIT, commit `7e378be413d4`) — model-written
  Python over CDP with pre-imported helpers and persistent state.

## Already on master, so skipped (built on, not rebuilt)

- **Tool-call cards and yes/no approval inbox** — `panel.js` already had timer
  cards and `createApprovalInbox`. Left as the panel's model; the Telegram
  bubble surface is a separate controller over the same tool events.
- **Telegram commands and chunking** — `ai-cli.js` already had
  `TELEGRAM_COMMANDS`, `parseTelegramCommand`, `TELEGRAM_LIMIT`, `chunkReply`,
  `TELEGRAM_COALESCE_MS`, allowlist and secret check. Reused; not duplicated.
- **Browser worker** — `ava-browse.js` + `scripts/ava-browse-worker.mjs`
  already own a Playwright persistent-profile browser with a sign-in gate.
  Left for shop/browse; the new CDP Python tool is its own worker
  (`scripts/ava-cdp-worker.mjs`) because the requirements differ.
- **Context compaction** — `compaction.js` (65% measured checkpoints, facts
  kept) is used by the new loop through `maybeCompact`, not replaced.
- **Safety stops** — `ava-stops.js` already holds malware, foreign systems,
  weapons and illegal; Full Access keeps malware, foreign-systems and weapons
  and adds the spending stop the brief asks for.
- **Secret store and redaction** — `apps.js` and the 0600 stores under
  `~/.avante/secrets/` already exist. The chat secret store is a new file
  (`~/.avante/secrets/chat.json`) with its own pure scrub rule so passwords and
  card data never enter chat history.
- **Memory, lessons and skills** — `recall.js`, `knowledge/LESSONS.md`,
  `registry/skills.json` and the router already exist. Session search, a skill
  learned from a finished task and the periodic memory nudge were missing and
  are added in `ava-learning.js`.

## What changed

- `packages/avante-engine-sdk/src/ava-agent.js` — real agent loop:
  `runAgentTurn` calls the model, runs tool calls, appends results, enforces
  the turn cap (`DEFAULT_TURN_CAP = 60`), switches to `fallbackModel` once on
  429/5xx, compresses through `maybeCompact`, and returns a plain
  `stopSummary()` on every exit, including the cap and errors.
- `packages/avante-engine-sdk/src/telegram-turn.js` — Hermes-style Telegram
  turn: one status bubble edited in place
  (`Working — 5 min — iteration 18/60`), status-key → message-id map, one
  bubble per tool call with a human intent line, final answer streamed by
  editing one bubble, 20-call/5-second sliding limiter, silent tool bubbles and
  status edits, pin the user message and unpin it in `finally` even on error,
  configurable cap, and a summary always posted on the last iteration.
- `packages/avante-engine-sdk/src/full-access.js` — Full Access mode on by
  default (`AVANTE_FULL_ACCESS=1`; set `AVANTE_FULL_ACCESS=0` to turn off);
  status line while on; covers shell, files, processes, browser and
  packages; destructive commands (delete, format, kill, stop a service,
  overwrite outside the project) need one short confirm tap showing the exact
  command, single use and bound to that command; the four stops (malware,
  non-owned systems, weapons, spending) still refuse.
- `packages/avante-engine-sdk/src/ava-python-browser.js` +
  `scripts/ava-cdp-worker.mjs` + `scripts/ava-python-browser.mjs` — browser
  tool running model-written Python over CDP in a separate worker process.
  Helpers `goto`, `click`, `fill`, `js`, `screenshot`, `state` are pre-imported
  on every call and `state` persists across calls. Calls have a timeout and a
  stuck worker never hangs the caller.
- `packages/avante-engine-sdk/src/ava-secrets.js` +
  `scripts/lib/ava-chat-secrets.mjs` — the chat secret store outside the chat
  and the repo, `{{secret:name}}` resolution only at use time, scrub of stored
  values, token shapes and Luhn-valid card numbers from chat, logs and history.
- `packages/avante-engine-sdk/src/ava-learning.js` + `scripts/ava-learn.mjs` —
  session search, a skill note learned from a finished task (needs an outcome),
  and the periodic memory nudge every N turns once per turn.
- `scripts/ava-agent.mjs` — CLI that runs the real loop through the FCC free
  lanes with read_file, list_dir, write_file, run and browser tools; Full
  Access on by default.
- `scripts/test-ava-hermes.mjs` — 22 proofs including property tests and the
  named invariants.

## R-119 extension (2026-12-15)

This pass adds the surfaces the first Hermes pass left as modules:

- `packages/avante-engine-sdk/src/telegram-bot.js` — the Bot API transport for
  `@avanteenginebot` with an injected `fetch` (the token never appears in an
  error line), the one-tap confirm keyboard, message parsing and
  `handleTelegramMessage()`, which wires `createTelegramTurn()` to
  `runAgentTurn()`. The final answer is sent once and edited in the same
  bubble; tool bubbles and status edits are silent; the pin is removed in the
  turn's `finally` even on error; the turn cap reads `config.turnCap`,
  `maxIterations`, `AVANTE_TURN_CAP` or `TURN_CAP`, default 60.
- `packages/avante-engine-sdk/src/full-access.js` — every run is logged with
  its output scrubbed; `lastCommands()` and `lastCommandsText()` let Andy see
  the last commands in chat; a destructive command is recorded only after a
  single-use confirm; a command that needs admin on a machine we do not own
  stops with one plain line. The four hard stops are unchanged.
- `packages/avante-engine-sdk/src/ava-desktop.js` — the new view model:
  `DESKTOP_SHORTCUTS` (New session, Capabilities, Messaging, Inbox, Artifacts,
  Scheduled jobs), `RAIL_LABELS` (PINNED, PROJECTS, SESSIONS, TELEGRAM chats,
  CRON JOBS), session tabs plus `+`, `formatDesktopAnswer()` (headline,
  bullets, inline code), `changedFilesCard()` (per-file `+N -N`, Review and a
  real diff view) and a bottom status bar with engine, model and cache.
- `packages/avante-engine-sdk/src/ava-research.js` — the public-only research
  report: headline names the sub-agent and part count, findings grouped by
  type with a source each, dead ends, a confidence note where proof is
  missing, assets saved at real size, one job per sub-agent and a drip merge.
  Breach-database, password, home-address and phone-hunting requests stay out.
- `examples/ava-desktop/` — the preview now draws the shortcuts, grouped rail,
  session tabs, answer shape, changed-files card with Review and diff view,
  and the status bar. Every panel change replays a 180 ms motion; there is no
  reduced-motion rule.
- `scripts/test-ava-hermes-pass.mjs` — 13 more proofs: Bot API mapping, one
  status id, pin removal on error, no secret in transport or log, destructive
  confirm recording, Full Access log/admin stop, desktop view and preview,
  research shape and real-size assets.

Credits stay in the source notes: NousResearch/hermes-agent (Nous Research,
MIT), ada682/hermes-telegram-userbot (MIT) and browser-use/browser-harness
(MIT). No upstream code was copied.

## Invariants (each held by a test)

1. **The status bubble is one message id.** Sent once; every status update is
   an edit of that id; `map["status:<chat>"]` is the id.
2. **The pin is removed even on error.** `run()` unpins in `finally`; a throw
   in the work still calls `unpinChatMessage` with the pinned message id.
3. **No secret in a chat bubble or log line.** Every outgoing text is scrubbed
   against the store's values and token shapes before the transport sees it.
4. **The last iteration always posts a summary.** Capped loop, error stop and
   normal finish all end with a non-empty summary on the status bubble.
5. **Local lane never hangs offline** (piece 5) and **the night runner never
   pushes, deploys, sends or spends** (piece 6) are proved in their own suites.

## What was not verified

- No live Telegram bot token or chat was used; the transport is injected and
  tested with a recording fake.
- No live browser or Python run happened here (no Chrome in this environment);
  the CDP bridge and tool are proved with fake CDP calls and a fake worker.
- No speed target: this piece is new surfaces with no before/after claim.

## Files

```
packages/avante-engine-sdk/src/ava-secrets.js
packages/avante-engine-sdk/src/ava-agent.js
packages/avante-engine-sdk/src/telegram-turn.js
packages/avante-engine-sdk/src/full-access.js
packages/avante-engine-sdk/src/ava-python-browser.js
packages/avante-engine-sdk/src/ava-learning.js
scripts/lib/ava-chat-secrets.mjs
scripts/ava-cdp-worker.mjs
scripts/ava-python-browser.mjs
scripts/ava-agent.mjs
scripts/ava-learn.mjs
scripts/test-ava-hermes.mjs
scripts/test-ava-hermes-pass.mjs
packages/avante-engine-sdk/src/telegram-bot.js
packages/avante-engine-sdk/src/ava-research.js
packages/avante-engine-sdk/src/research-report.js
```
