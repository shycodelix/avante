# Desktop GUI parity

The desktop panel puts Ava's work in the same pixel-desktop language as the
rest of the OS. The data model is `packages/avante-engine-sdk/src/ava-desktop.js`
(pure); the static preview that draws it is `examples/ava-desktop/index.html`
with `ava-desktop.css` and `ava-desktop.js`. There is **no speed target** for
this piece and no timing claim.

## Tabs and panels

- **SESSIONS / BOTS tabs.** `DESKTOP_TABS` is the one list of tab ids and
  labels; `desktopView({ tab })` marks the active tab. The tabs sit on the
  left above the shortcuts. The BOTS tab lists each bot's name, handle, scope
  and model (`botsList`), while the sessions rail stays in place.
- **Shortcuts row.** `DESKTOP_SHORTCUTS` is New session, Capabilities,
  Messaging, Inbox, Artifacts and Scheduled jobs; `desktopView().shortcuts`
  carries one entry per label for the row under the tabs.
- **Session tabs and prompt bar.** `desktopView().sessionTabs` lists the open
  sessions with the active one marked, `newTab` is the `+` button, and
  `promptBar` is the plain ask field.
- **Answer shape.** `formatDesktopAnswer()` returns a short headline, bullets
  and inline code; `desktopView().answer` is that shape for the main pane.
- **Changed-files card.** `changedFilesCard()` returns `N files changed`, one
  row per file with a `+N -N` delta, a `Review` button and a real diff view
  (`diffView` lines marked add, del or meta).
- **Session search.** `searchSessions(sessions, query)` matches every word of
  the query against title, project, chat and id, ranks by hit count, and
  returns the unchanged rows for an empty query.
- **Project and chat groups, pinned sessions.** `groupSessions()` puts each
  session in the first group it qualifies for, in the order pinned → projects
  → chats → bots. `kind: "telegram"` and `kind: "bot"` land in bots; a pinned
  session lands in pinned and never appears twice. `railList()` is the ordered
  non-empty grouping a renderer draws, with the labels PINNED, PROJECTS,
  SESSIONS, TELEGRAM chats and CRON JOBS and a coarse age (`now`, `8m`, `3h`,
  `2d`). The open session carries a thin left accent in the preview.
- **Cron jobs list.** `cronJobsList(jobs, now)` shows every job's title,
  schedule, paused state and next fire in Manila time (`next 2026-12-17 08:00
  Manila`), or `paused`.
- **Model picker with use hints.** `modelPickerRows(lanes, { current, effort })`
  returns one row per enabled lane with name, tag (`local`, `cloud · free`,
  `cloud`), use hint (`light`, `fast code`, `reasoning`) and effort, plus the
  `sendRow` line for the selected model.
- **File diff cards.** A diff is a `diffCard()` from `cards.js`: path, `+N −M`
  summary and the patch, with `+` and `-` lines coloured in the preview.
- **Video editing skill.** `VIDEO_SKILL_BOT` from `video-edit.js` is the BOTS
  row for `video-editing` (`ClipfarmBot`, `@clipfarm`, `/edit`, `/clip`,
  `/captions`, `/reframe`, `/status`, `/cancel`), and the preview's SESSIONS
  rail carries the `Video editing — clipfarm` session; the skill also appears
  in `/skills`, `/help` and the chat's skill list.
- **Composer machine and Full Access.** `desktopView({ machines, machine, fullAccess })`
  carries `machine` (default `this machine only`; a disconnected machine says
  so) and `fullAccess` (on by default via `AVANTE_FULL_ACCESS=1`, status line
  while on). Both are in `composer` as well as the top level.
- **Live status for engine, model and cache.** `liveStatus({ engine, model,
  cache })` builds three rows — engine up/down and version/pid, current model
  and effort, cache entries/hit rate/bytes — with every value scrubbed of token
  shapes, so a secret cannot reach the status box. `desktopView().statusBar`
  is the one-line bottom bar: `engine alive · model <id> · cache <n> entries ·
  <hit>% hit`.
- **Motion on every panel change.** The preview replays a 180 ms `panel-in`
  animation on every card, rail group and the status bar. There is no
  `prefers-reduced-motion` rule; motion is never reduced.

## The desktop OS look

`DESKTOP_TOKENS` and `examples/ava-desktop/ava-desktop.css` copy the pixel
desktop tokens from `shycodelix-site/app/pixel-os.css`: ink `#120b1e`, title
bar `#123564` with its `#1b4c7f` stripe, face `#efe9d8`, face 2 `#fbf7ea`, line
`#2a2140`, green `#39d353`, amber `#ffd76a`, cyan `#7fd1ff`, red `#e5484d`, tang
`#ff7a1a`. Geometry follows the desktop's own rules: square corners
(`border-radius: 0`), 3px ink window border, 2px ink dividers, 4px hard bevel
shadow, pixel/micro font roles for chrome and DM Sans for reading text, and a
visible tang focus ring. The layout collapses to one column under 720px.

## Preview

Open `examples/ava-desktop/index.html` from a local static server (the script
imports the SDK module as ESM, so `file://` will not load it). The sample data
is declared in `ava-desktop.js`; nothing calls the network and no key exists.
The five proofs live in `scripts/test-ava-parity-7-desktop.mjs`; the new view
fields and the preview motion are proved in `scripts/test-ava-hermes-pass.mjs`.

## Limits

- The preview is a static panel with sample data, not a live bridge to the
  engine; a host wires `desktopView()` to its own stores.
- Session search is substring matching over four fields, not semantic search.
- The example depends on the browser loading the repo's module tree as served
  files; a bundled surface copies the pure module into its own build.
