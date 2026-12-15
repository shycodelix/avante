# 0007 — desktop GUI parity (part 7)

- Base: `7f06c2f40a87efc06d5ec2caec68029aef8ee2a5` (`7f06c2f`)
- Content head: `86a6c67727219cdac7c63a8c3a572df951c39b49` (`86a6c67`)
- Apply: `git apply patches/ava-parity/0007/0007-desktop.patch`
- Lines: **+877 / −1** (8 files)

## What it adds

- `packages/avante-engine-sdk/src/ava-desktop.js` — the pure desktop view model:
  - `DESKTOP_TABS`: `SESSIONS`, `BOTS`; `desktopView({ tab, … })` builds the
    whole panel.
  - `searchSessions`, `groupSessions`, `railList`: session search, pinned →
    projects → chats → bots grouping with one appearance per session and coarse
    ages.
  - `cronJobsList`: title, schedule, paused state and next Manila fire.
  - `modelPickerRows`: name, tag (`local`/`cloud · free`/`cloud`), use hint
    (`light`/`fast code`/`reasoning`), effort and send row.
  - `liveStatus`: engine (up/down, version/pid), model (id, effort), cache
    (entries, hit rate, bytes), scrubbed of token shapes.
  - `botsList`: BOTS tab rows with handle, scope, model and active marker.
- `examples/ava-desktop/` — a static preview (`index.html`,
  `ava-desktop.css`, `ava-desktop.js`) drawing the view model with the desktop
  OS pixel tokens: square corners, 3px ink border, striped blue title bar, hard
  bevel shadows, pixel/micro chrome fonts, DM Sans reading text, tang focus
  ring, single column at phone width.
- `scripts/test-parts.mjs` adds the `parity` part and `package.json` adds
  `npm run parity` for all seven suites.
- `docs/ava-desktop.md` documents tabs, panels, look tokens, preview and limits.

## Tests

`scripts/test-ava-parity-7-desktop.mjs` — five properties: tabs/search/groups/
pinned once; cron list with next Manila fire and paused; model picker hints and
selection; live status rows with secret scrub and down state; diff card, bots
tab, token values and preview file checks. `npm run parity` and `npm test`
(`test-parts.mjs`) include it.

## Speed

No speed target; no timing claim.

## Rule 2

+877 / −1. The one deletion is the trailing script-list line in `package.json`
replaced to add `parity`. New view model, static preview, docs and tests;
nothing safe to delete. Cannot be halved.

## Invariants

- SESSIONS and BOTS tabs exist; pinned appears once; project/chat groups are
  real; cron rows say when they fire next; picker rows carry hints; live status
  never leaks a secret; desktop tokens match the desktop OS.
