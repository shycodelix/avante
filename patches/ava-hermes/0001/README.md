# ava-hermes 0001 — R-119

Absorb Hermes Agent lessons into Ava's Telegram bot, Full Access, Desktop UI
and research report.

- Base: `121b4f7a` (master after the R-118 number fix).
- Feature commit: `bca3d0c2`.
- Apply: `git apply 0001/0001-ava-hermes.patch` (19 files, +1,696 / −34).
- Ledger row: R-119. Roadmap entry: R-119.
- The older R-101 patch is kept whole in `../r101/`; it is not part of this set.

## What it adds

- **Telegram bot** (`packages/avante-engine-sdk/src/telegram-bot.js`,
  `scripts/ava-telegram-bot.mjs`): Bot API transport for `@avanteenginebot`
  with an injected `fetch`; the token never appears in an error line. One
  status bubble edited in place; one silent bubble per tool call with a human
  intent line; the final answer sent once and edited in the same bubble; 20
  calls per 5 s; the user message pinned and unpinned in `finally` even on
  error; turn cap from `config.turnCap`, `maxIterations`, `AVANTE_TURN_CAP` or
  `TURN_CAP`, default 60, with a one-line stop summary.
- **Full Access** (`full-access.js`): every run logged with scrubbed output;
  `lastCommands()` / `lastCommandsText()` show the last commands in chat; a
  destructive command is recorded only after a single-use confirm showing the
  exact command; a command that needs admin on a machine we do not own stops
  with one plain line. The four hard stops and one-cart-per-store rules are
  unchanged.
- **Desktop UI** (`ava-desktop.js`, `examples/ava-desktop/`): SESSIONS/BOTS
  tabs on the left, shortcuts row (New session, Capabilities, Messaging,
  Inbox, Artifacts, Scheduled jobs), session search, PINNED / PROJECTS /
  SESSIONS / TELEGRAM chats / CRON JOBS groups, open-session left accent,
  session tabs plus `+`, plain prompt bar, headline/bullets/inline-code
  answers, `N files changed` card with per-file `+N -N` and a Review button
  behind a real diff view, bottom status bar with engine/model/cache, and
  180 ms motion on every panel change with no reduced-motion rule.
- **Research report** (`ava-research.js`, `research-report.js`): public
  sources only; headline names the sub-agent and part count; findings grouped
  by type with a source each; dead-ends line; confidence note where proof is
  missing; assets saved at real size; one job per sub-agent and a drip merge;
  breach-database, password, home-address and phone-hunting requests stay out.
- **Docs**: `docs/ava-hermes.md`, `docs/ava-desktop.md`,
  `docs/ava-research-report.md`, `docs/roadmap.md`.

## Proof

- `node --test scripts/test-ava-hermes-pass.mjs` — 13/13.
- Existing `scripts/test-ava-hermes.mjs` — 22/22.
- Existing `scripts/test-ava-parity-7-desktop.mjs` — 5/5.
- Focused run with `scripts/test-ava-shop.mjs` — 58/58.
- `npm run typecheck` — 0.
- `npm run check:guards` — pass.
- Patch applies cleanly to base `121b4f7a` (`git apply --check` 0).

## Invariants proved

- The status bubble is always one message id.
- The pin is removed even when the turn errors.
- No secret reaches a log line or a chat message.
- The last iteration always posts a summary.
- A destructive command never runs without a recorded confirm.

## Limits

- No live Telegram token or chat was used; the transport is injected and
  tested with a recording fake.
- No live browser or Python run happened here.
- No speed target and no before/after speed claim. The status bubble and pin
  are correctness and noise changes, not measured latency changes.
- No existing working code was deleted; the change cannot be halved because
  each surface is required by the brief.
