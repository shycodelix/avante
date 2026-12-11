# 0001 — The Desktop OS Terminal runs the seven plugins

Consumer: `shycodelix/shycodelix-site` at **`cc70347`**. Patch: `terminal-plugin-host.patch`.
Files: `components/Terminal.js`, `packages/avante-engine/src/plugins/context-compressor.js`, `packages/avante-engine/src/plugins/degeneration-guard.js`, `packages/avante-engine/src/plugins/dsh-awake.js`, `packages/avante-engine/src/plugins/index.js`, `packages/avante-engine/src/plugins/rea.js`, `packages/avante-engine/src/plugins/reasoning-effort-router.js`, `packages/avante-engine/src/plugins/system-prompt-rewriter.js`, `packages/avante-engine/src/plugins/tool-call-leak-guard.js`.

`packages/avante-engine/src/plugins/` is the engine's host, copied beside the
agent the terminal already reads. `/plugins` lists every plugin with `on` or
`off` and its hooks; `/plugins <id>` switches one; `/awake on|off|status`
drives `dsh-awake` with `navigator.wakeLock` for a tab.

The gate imports the copied host in the clone: seven plugins load, one is
switched off and proven not to answer, it comes back, and the browser lock is
named. `components/Terminal.js` passes eslint with the site's config.

Not seen in a browser: this pass has no Chromium, so the two new help lines
and the panel are the site's own capture.

## How this was checked

- `git apply --check` on a clean tree of `cc70347` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
