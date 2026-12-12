# openworld-exe/0001 — one door, honestly labelled

Consumer: `shycodelix/shycodelix-site` at **`c1842851`**. Landing commit: see the
ledger row this pass added.

Files: `site-rebuild.patch` (31 files), plus three files this set publishes but
does not land itself:

- `windows-build.yml` → lands as `.github/workflows/windows-build.yml`
- `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/src/main.rs`,
  `src-tauri/tauri.conf.json` → land at the repo root

The consumer's `.github/workflows/` was not touched by this pass, as instructed.

## 1. One entrance

`AVANTE_OPEN_WORLD.EXE` is an app on the desk, in the same shape as
`TOOLS/SENS_CONVERTER.EXE`: the extension is visible, because the file is what
the visitor opens.

- `lib/desktop/apps.js`: the app entry (title `AVANTE_OPEN_WORLD.EXE`, 980×620)
  and a Dock slot. The Dock stays at eight, because `check:desktop` holds it to
  eight for a phone; Browser gave its slot to the world and stays one keystroke
  away in Launchpad and Spotlight.
- `components/desktop/DesktopShell.js`: a desktop icon on the wallpaper, and
  `closeWindow` in the app context so an app can close its own window.
- `components/desktop/AppBody.js`: the app body, loaded lazily — the world's
  canvas and renderer are never in the desk's first bundle.
- `components/OpenWorldApp.js`: the window. It mounts the world with
  `embedded`, carries one small line that says this is the web build and links
  the Windows binary, and takes `Esc` in the capture phase so it closes the
  window before the world's own Escape (pause) handler sees the key.
- `components/RoomWalk.js`: two props, `embedded` (the world drops its
  document-level `id="content"`, which the desk already owns) and `onExit`
  ("Step back", the pause menu's leave, and the back hook close the window
  instead of navigating). Its `.rw` root is `position: fixed; z-index: 60` on
  its own route; inside the app it is `position: absolute; z-index: 0` inside
  `.ow-app-frame`, so it cannot paint over the desk's chrome.
- `app/desktop.css`: the icon, the app frame, the line, and the window-layer
  fix below.

**One bug the browser found:** `.desk-win-layer` covers the whole desk and ate
every press meant for the icon. It is now `pointer-events: none`, and
`.desk-win` is `pointer-events: auto`. Without that, the icon was decoration.

## 2. Every other door removed

- `app/os/page.js` no longer boots the world: it renders `WorldRedirect`, which
  `window.location.replace`s to `/os/desktop/`. A saved `/os` link lands on the
  desk with the `.exe` closed. It keeps its canonical, a BreadcrumbList
  (reader → desktop) and `robots: noindex`, so the route is a signpost, not a
  page.
- Removed or repointed: the reader hero link, the `Launch Avante Open World`
  button, both world rows in the lab block, the reader footer link, the rail's
  `Enter open world` door and its `R` key, the command palette's world entry,
  the links page, the 404 list, the room's monitor link, `LabMonitor`'s "Enter
  the room", the old Desktop's palette item and links, the Scenes app's "Walk
  it", `CreatorRoom3D`'s street link, and the room's lab destination.
- `app/sitemap.js`: `/os` is dropped; `/os/desktop` stays.
- `components/Curtain.js`: the reader is the only full surface now; the
  reader↔world mode wipe had no second surface to land on.

## 3. The checks follow the door

Every harness that loaded `/os/?mode=world` now opens the desk and presses
`AVANTE_OPEN_WORLD.EXE`: `scripts/lib/open-world.mjs` does it once, and
`check-boot`, `check-hud`, `check-world`, `shoot-world`, `workbench-browser`,
`a11y-audit` and `contrast-audit` call it. The review flags (`debug=1`,
`facing=desk`, `contract=`) ride on the desk's URL and the world still reads
them from there.

New gate: `node scripts/check-world-entry.mjs` — 377 source files, fails on any
`href="/os"`, `/os/?mode=…`, `/os?mode=…`, `?mode=world` or
`?mode=open-world`, and fails if the one door is incomplete.

## 4. The Windows binary

`windows-build.yml` builds a Tauri 2 shell over the exported site on
`windows-latest`, with `--no-bundle` (so the artifact is the plain `.exe`, not
an installer), uploads it as **`avante-open-world-windows`**, and attaches it to
a release on a `v*` tag. `src-tauri/` is the shell it builds.

**Landed and green.** The workflow and the shell are in `shycodelix-site` now.
Run 3 (`48853536380`, site `c3783737`) completed green and uploaded
`avante-open-world-windows`, a 47.3 MB `.exe`. Two runs failed first, both repo
faults: `build:export` sets `NEXT_BUILD_MODE=export` inline, which cmd.exe on
Windows cannot run (the mode is a step env var now), and `tauri-build` needs
`icons/icon.ico` for the Windows resource file (the mark is rendered to a 1024
PNG and `tauri icon` writes the set). The icon set is committed with the shell.
A tagged `v*` push is what attaches the `.exe` to a release; a dispatch only
uploads the artifact. The `.exe` icon still runs the web build in a browser —
never native code.

## Measured in a browser (exported build, DPR 2, 1440×900)

- `/os/` → lands at `/os/desktop/`, desk mounted, `.ow-app` count **0**.
- desktop icon click → a window titled **AVANTE_OPEN_WORLD.EXE**, 980×620; the
  world fills 950×522; a canvas mounted; no page errors.
- the line reads: "Web build, running here. The Windows .exe is built by the
  repo's Windows workflow: download AVANTE_OPEN_WORLD.EXE."
- one Dock item with that name.
- `Esc` → `.ow-app` count **0**: back on the desk.
- `/os/desktop/?debug=1` + the icon: `window.__avante()` answers inside the
  window (the harness's own path).

## Gates, in a checkout of `c1842851` with the patch applied

- `node scripts/check-world-entry.mjs` — exit 0 (377 files).
- `npm run assets:check` (verify-3d-assets) — exit 0, 40 assets verified.
- `npm run check:glb` — 38 models parse.
- `npm run check:props` — 6 props.
- `npm run check:fidelity` — 291 files, 0 unexcused caps.
- `npm test` — exit 0.
- `npm run build` — exit 0.
- `npm run build:export` — exit 0.
- `npm run check:export` — exit 0 (27 pages).
- `npm run check:components`, `check:desktop` — exit 0.

**Not seen:** the Windows workflow (unrun), the world's picture under software
GL (screenshots of the WebGL canvas time out in this sandbox), and the app at
390 px — the desk hides the wallpaper icon at 640 px and below, where the Dock
and Launchpad carry the same app.
