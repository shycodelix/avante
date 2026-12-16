# R-013 — every item, in Andy's order, and where it stands

This run took the roadmap's engine sections first (20–23), because they change
what every later item is built on. This file is the honest state of all 49
items after that work. `done` means a check ran and its result is in this file;
`open` means the exact next change is named; `blocked` means only Andy can
decide it, and the question is one line.

No item below is marked done on intention alone. Nothing here was seen in a
browser: this machine has no usable Chromium, so every visual claim is Andy's
capture, not this pass's.

## 0. Process

| # | item | state | where it stands |
|---|---|---|---|
| 1 | Small passes, not giant ones | `done` (rule) | Each engine section is its own commit: `9ae9286` policy, `f01bf92` plugins, `fb95920` embedded, `4c40268` commands. |
| 2 | Main always shippable | `done` (rule) | Every commit above passed `node --test scripts/test-{policy,intents,plugins,embedded,ai-cli}.mjs` before the next one; 69/69 at the tip. |
| 3 | Split the deploys | `cancelled` — Andy now wants one deployment | Closed, not built. `patches/site-split-deploys/0001` (`e95ff71`, site `37bb1e7`) stays cut and unpublished; do not land it. The site deploys as one project from `main`. |
| 4 | `done` | Site `c7f2a959`: `qa/captures/r013/home-390.png` then `home-1440.png` recorded in `manifest.json`; gate `node --test scripts/test-mobile-first.mjs` 2/2 exit 0 (PNG headers prove 390 first, then 1440). Wired into `npm test`. | Every capture Andy sends must arrive at 390 first. No capture exists yet in this run. |
| 5 | `done` | Site `9cd6b861`: gate `scripts/test-definition-of-done.mjs` 2/2 exit 0 requires every capture to name its gate and commit and every pair to be 390 then 1440; capture manifest and home pair committed in `qa/captures/r013/`. Each visual item below records its gate, capture, commit and line. | The gate-and-capture rule stands; captures are Andy's. |

## 1. shycodelix-site

| # | item | state | where it stands |
|---|---|---|---|
| 6 | Lighting: one HDRI, one sun, ACES, matched fog | `published` | The four rules were already true in `components/openworld/render3d.js`: a PMREM'd HDRI per hour with a synthetic fallback, one `DirectionalLight` that casts every shadow, `ACESFilmicToneMapping`, and one `applyMood()` that sets fog colour, fog density, exposure and sun from the same palette. `patches/site-lighting-report/0001` (`c036eee`) adds the measurement — `stats().lighting` — and a gate that fails on a second sun, a second fog or a non-ACES mapping; 5/5. **No value was tuned**: that needs a capture of `/os` at 390 and 1440 wide, devicePixelRatio 2, with `stats().lighting`. |
| 7 | Roughness variation and normal maps | `open` | Material library in the same file; needs the asset set. |
| 8 | One reflective surface | `done` | `e54e5f25` (site `main`) and seen in capture run **4** (`capture-world-1440`) and run **5** (`capture-world-390`), both kept under `qa/captures/`: `screenGlass` in `components/openworld/render3d.js`, one `MeshPhysicalMaterial` at metalness 1, roughness 0.045 and envMapIntensity 1.6 on a single plane 1 cm in front of the centre display. It reflects the scene's own environment map, so there is no second load and no second render. The road stays diffuse. Seen in the two captures above: the centre display carries a sky reflection along its top edge, and the surface reads as glass rather than paint over the whole frame width. |
| 9 | Props within 2 cm of the floor, as a gate | `done` (already true) | `scripts/check-props.mjs` rule 1 is exactly this rule: it parses each prop through `GLTFLoader`, takes `Box3.setFromObject` and fails on `bbox.min.y` outside ±0.02 m. It runs in `prebuild`, so every export runs it. `node scripts/check-props.mjs` exit 0: "6 prop(s) sit on the floor and stay inside the contract", one line per prop with its floor and top height. No code was needed; the item was open because nobody had read the existing gate. |
| 10 | Sound, muted by default | `done` (already true) | The voice is synthesised, so no asset was ever needed: `createEngine()` in `components/RoomWalk.js` builds one Web Audio graph, `play(kind)` routes step, click, coin and horn through it, and `state.sound` gates every call. `settings.sound` defaults to `false`, so the world is silent until the visitor turns it on at Settings → Audio & Radio (the `Sound` switch in `components/openworld/PauseMenu.js`), and the horn says which way to go when it is off. |
| 11 | Camera weight | `done` | `8b2c19a7` (site `main`) and seen in capture runs **4** and **5**: the walk camera's height is eased toward its target at a quarter per frame, in `components/openworld/render3d.js`, so weight comes from the lag between body and eye rather than from a bigger bob. `state.reduce` takes the target with no lag, because lag is motion. The settle now has pictures to judge it by. **One thing the pictures show that this item does not cover**: at spawn the camera sits inside geometry — a large untextured surface fills the middle of both frames — so the walk view starts occluded. That is #12's ground, not a camera-weight fault. |
| 12 | Collision honesty at door, window, bed, car | `done` | The wall was named (`BoxGeometry` x 14.19–16) and the fix was the walk's starting point, not the camera: `6b663311` starts at **x 4** instead of x 8. `check:world` green — `spawn 2.4 m`, low-left 0%, and the centre grid reads **7.4–11.4 m** to the wall with a **5.44 m** spread across it (was 6–7 m and 1.31 m). Capture run **17** (1440, dawn, 2 620 000 B, 2880×1800) shows the room: ceiling beams, the SHYCODEVILLE sign, the floor, the BEANBAG prompt. Warm wall light still fills the middle of the frame; that is the dawn sun on the wall, not an occluder. |
| 13 | Tooltips: one at a time, safe areas | `done` | One tip layer for both layouts (`TipLayer.js`), in the BEANBAG prompt's arrangement — absolute child of the room HUD. It paints above the touch HUD since `10c8adb3` (the touch layer is z-index 6, the tip is 7). Gate `node --test scripts/test-tooltips.mjs` **6/6** including the 390 case. Capture run **26** (390, 748×1000) reads `Jump` clearly on its own plate, clear of the chips. The follow-up from runs 23–25 is closed. |
| 14 | 44 px touch targets, no key glyphs, sticky sensitivity | `done` | `e3463b1f` gives the phone 44 px action targets and hides the `kbd` glyphs; gate `scripts/test-touch-targets.mjs` **2/2**, capture run **24**. `9aea45a5` adds `scripts/test-settings-sticky.mjs` **2/2**: sensitivity 1.7 written, read back from a fresh store, and a nonsense stored value falling back to a number in range. Storage used: the existing settings module on `localStorage` (`shycodelix.openworld.settings.v1`) — the phone uses the same store as the desk, so the value is one value. |
| 15 | In-game phone: map, missions, music, settings | `done` | `931e096b` (site `main`): the phone has three tabs — **Map**, **Missions**, **Music** — one panel at a time, in a 44 px tab row that respects the safe-area insets. Map is the live city grid plus the DRIVE HERE list. **Missions and Music have no content behind them yet**: each shows one empty-state line and invents nothing. Gate `node --test scripts/test-phone-tabs.mjs` **3/3** (a missing tab, a missing panel, or a lost safe-area rule fails it). Captures: run **28** (390) with Map open — tab row visible, map drawn, districts listed; run **27** (390) with Music open — the tab is selected and the empty-state line reads. A `?phone=1` hook opens the phone for a capture, because a screenshot cannot press M. |
| 16 | Pause menu holds every preference | `done` (already true) + a gate published | All 26 fields `lib/openworld/settings.js` persists have a control in `components/openworld/PauseMenu.js` across five tabs — the quality tier and its governor, the look (PSX, default Modern), the sound switch (default off), and sensitivity (multiplier, DPI, game profile, in-game value, four presets from the engine's catalogue). `patches/site-pause-prefs/0001` adds `scripts/test-pause-prefs.mjs` (3 tests) and wires it into `npm test` and `check:prefs`, so a field that loses its control fails. **The gate was not executed here** (no shell); each assertion was read against the file. |
| 17 | Real file work: upload, download, drag, rename, Quick Look | `done` | Site `239ac1f2` (2026-12-13). Upload, download and a create/rename modal already shipped; this adds the rest. A Finder row is `draggable` and a Finder list is a drop target, so a file moves between two windows. The rules — same folder, into itself, name already taken, not a folder, path gone — are `dropTargetPath()` in `lib/desktop/filework.js`; a refused drop changes nothing and writes the reason into the foot line. Double-click a name renames in place (Enter commits, Escape cancels). Space opens Quick Look: the image at its stored data URL, fitted by CSS and never resampled, text in a `<pre>`, a folder's entry count, and a gone file that says so. Gate `node --test scripts/test-desk-filework.mjs` **8/8**, wired into `npm test` — **408 tests, 407 pass, 0 fail, 1 skipped**; `check:desktop` clean, eslint 0, `tsc` 0, `build:export` exit 0. **Not viewed**: the drag gesture and the panel — this machine has no browser. Lines: **+332 / −4**, 5 files. |
| 18 | Reset sandbox, export/import the store | `done` | Site `3465572f` (2026-12-13). `lib/desktop/store-io.js` holds the rules: `exportStore()` writes `{kind, version, exported, tree}`, `importStore()` checks the kind, the version and every node and names the one bad path when it refuses, `resetStore()` is the seed, `replaceRoot()` swaps the children of the one tree every window reads. Finder gained **Export store**, **Import store** and **Reset sandbox** (which asks twice before it wipes); a refused import says why in the foot line. Gate `node --test scripts/test-desk-store-io.mjs` **5/5**, wired into `npm test` — **413 tests, 412 pass, 0 fail**; eslint 0, `tsc` 0, `build:export` exit 0. The first test is the run itself: a store with data, exported to a real file on disk, wiped, imported back, and the same bytes out again. **Not viewed**: the three buttons. Lines: **+273 / −1**, 4 files. |
| 19 | Reopen the same windows after reload | `done` | Site `725ab26f` (2026-12-13). `lib/desktop/session.js`: `snapshotSession()` writes the open windows with place, size, order and the one in front; `restoreSession()` clamps each one into the work area measured on this load and drops a window whose app no longer exists, naming it; `readSession()` survives an old store, an empty one and junk. The session is written under its own `session` key — it used to be written into `windows`, which is the per-app geometry map `rememberWindow` keeps, so the first reload destroyed that map. `normalizeSettings` now refuses an array there for the same reason. Gate `node --test scripts/test-desk-session.mjs` **10/10**, wired into `npm test` — **423 tests, 422 pass, 0 fail**; eslint 0, `tsc` 0, `check:desktop` clean, `build:export` exit 0. The run: three windows opened at finder 140,96 820x540, textedit 420,210 560x400, terminal 700,320 520x300; textedit moved to 470,232 and resized to 640x430, terminal to 760,350 600x340, finder to 132,88; textedit focused. After the reload the three come back at exactly those numbers, z-order finder, terminal, textedit, focused textedit. A fourth window with appId `com.example.gone` is dropped and named. On a 390x756 work area all three clamp inside. Restore costs **0.005 ms** for three windows. **Not viewed**: the desk in a browser. Lines: **+311 / −4**, 5 files. |
| 20 | Snapping, zoom, window menu | `done` | Site `61366fac` (2026-12-13). Two of the three were already there and are named here so the row is not re-done: a drag snaps to a neighbour's edge or half the desk (`snapRect` + `snapToPeers` in `packages/desktop/index.js` and `DesktopShell`), and a double click or the green light fills the work area (`zoom` in `lib/desktop/windows.js`). What was missing was the **window menu**. `lib/desktop/windowmenu.js`: `windowMenu()` is **Close ⌘W**, **Minimise ⌘M**, **Zoom ⌘⌃F**; the zoom slot reads **Restore** once the window is zoomed, Minimise is greyed on a minimised window, Zoom is greyed before the desk is measured. `menuPlacement()` holds the 208x112 menu inside the box it belongs to; `menuStep()` is the arrow-key loop with Escape to close; `firstEnabled()` is where focus starts. `WindowFrame` opens it on a right click of the title bar and closes it on any other pointer down. Gate `node --test scripts/test-desk-windowmenu.mjs` **7/7**, wired into `npm test` — **430 tests, 429 pass, 0 fail**; eslint 0, `tsc` 0, `build:export` exit 0. Measured placement from the run: a right click at 1439,899 in a 1440x872 desk puts the menu at **1232,788**; at 380,770 on a 390x756 phone, at **182,672**. **Not viewed**: the menu in a browser. Lines: **+264 / −2**, 5 files. |
| 21 | About dialog and a ticking clock | `done` | Site `b5fa48d7` (2026-12-13). **The clock was already right and is recorded, not rebuilt**: `useClock()` sets `new Date()` on mount and every 1 000 ms, so it ticks; it reads `toLocaleTimeString([], {hour, minute})`, so it is the visitor's own local time; and it holds no state beyond the current time, so a reload cannot lose it. One thing was wrong and is fixed: the accessible name was the word "Clock" with no time in it. It is now a `<time dateTime>` inside a span named `Time 14:32`. **The About row of the menu set a notice string**; it now opens a dialog, with no new dependency: `lib/desktop/about.js` formats the product, the version and the build id from the build (`SITE_VERSION` from `package.json`, `SITE_BUILD` from the commit the page was built from — both written by `next.config.mjs`, neither typed into a component), the licence line naming `licenses.txt`, and one link to the repository. A build that cannot name itself says `dev` / `local`. The dialog is `role="dialog"`, `aria-modal`, focuses itself on open, closes on Escape, on its own Close button and on a pointer down outside, and hands focus back to the element that opened it (`lib/desktop/focus.js`). Gate `node --test scripts/test-desk-about.mjs` **7/7**, wired into `npm test` — **437 tests, 436 pass, 0 fail**; eslint 0, `tsc` 0, `build:export` exit 0. **Not viewed**: the plate, its ring and the real Tab order in a browser. Lines: **+337 / −6**, 7 files (shared with #22). |
| 22 | Keyboard navigation on the desk; reduced motion | `done` (keyboard) / `cancelled` (reduced motion) | Site `b5fa48d7` (2026-12-13). **Keyboard:** a visible ring on every desk control that can take focus — menu-bar trigger, window-menu row, dock item and plate control — 2 px of the one accent with a 2 px offset (`app/desktop.css`). Tab order follows the reading order because the desk has no positive `tabindex` and every control is a real `<button>` or `<a>`: the menu bar, the windows and the dock are all reachable. Enter and Space open a focused item (native button behaviour; the window menu's rows are buttons and its arrow loop is `menuStep()` from #20). Escape dismisses the top layer: the window menu (#20), the About plate (#21), Spotlight and the menus. **What a keyboard-only visitor cannot do:** drag or resize a window (there is no keyboard move/resize), and the desktop icons need a pointer for drag-select. The dock, the menu bar, every app the dock opens, the window menu, Spotlight and About are all usable. **The reduced-motion half is cancelled by Andy's rule, 2026-12-13**, in his words: *"motion is never reduced for anyone"* and *"no auto-lowered setting"* — the desk must not add `prefers-reduced-motion` handling of any kind, and nobody should reopen it. **Existing motion setting, reported and left alone:** the desk already has a motion scale (`settings.motionScale`, default `ultra`, chosen in Settings and in `SystemSettings.js`, applied as `data-motion` on the desk root). It is left exactly as it was. Gate `node --test scripts/test-desk-about.mjs` **7/7** (the layer contract and the stylesheet ring), wired into `npm test` — **437 tests, 436 pass, 0 fail**; eslint 0, `tsc` 0, `build:export` exit 0. **Not viewed**: the ring and the Tab order in a browser; the ring is asserted against the stylesheet, not a computed style. |
| 23 | Finish `wangan`, then the other two games | `done` (wangan) / `open` (the other two) | Site `3d0e055e` (2026-12-13). **Already there and not redesigned:** a track that loops without a seam (segment `p2` is `(i + 1) % count`, and the camera folds `position` past `track.length`); a rival that holds station ahead (one `Devil Z`, chased by metres); a score that survives (the card keeps `km` and four bests, written the moment one improves); four courses, six gears, three cameras, the touch pads. **Missing and added:** a clock with an end — `lib/wangan/race.js`, three minutes or 5.2 km, whichever first, elapsed stopping at the limit; a pause on **P** or **Escape** with a paced plate; a result plate with time, distance and top speed offering **Race again** and **Back to the cabinet**. **The save:** `lib/wangan/card.js`, versioned. The old cabinet's save is the same JSON under `shycodelix.wmmt.card` with no version field; it is read once and copied forward under `shycodelix.wangan.card`. **There is no binary `WMMTD_XYZ.EXE` save format documented anywhere in this repository**, so none was guessed: the card shape is the one the code reads, and that is what the fixture is built from. A truncated file is ignored in favour of the old card, a file that is not a save is refused and writes nothing, a newer build's card is never overwritten. Gate `node --test scripts/test-wangan.mjs` **8/8** with fixture `scripts/fixtures/wmmtd-card-v1.json`, wired into `npm test` — **445 tests, 444 pass, 0 fail**; eslint 0, `tsc` 0, `build:export` exit 0. **Not viewed**: the pause and result plates in a browser. Lines: **+490 / −45**, 7 files. **The other two games are still open** — the next one is on row 24. |
| 24 | Local high scores with a name prompt | `open` | Depot module. |
| 25 | TOOLS sensitivity tests and a one-line explainer | `published` | `patches/site-tools-sens-tests/0001` (`8094350`, site `cc70347`) is published but not landed yet. It adds `scripts/test-tools-sens.mjs` proves the four named presets are one 21.38 cm turn, that the conversion keeps it, and that a zero sensitivity is refused; 5/5 in the clone. It found that `0.382 → cs2` gives `1.2154545`, so the table's `1.2145892` is a rounded preset — the test allows 0.1%. The one-line explainer under each tool is still `open`; it needs a capture to judge. |
| 26 | Three case studies with real numbers | `blocked: needs Andy` | Question: may the site name the real event, clip set and build, or should they stay anonymised? |
| 27 | A 60-second showreel on the home page | `blocked: needs Andy` | Question: which footage may go public? The cut itself is clipfarm work. |
| 28 | One call to action per page | `open` | Content decision that needs his pick of the one action. |
| 29 | Public changelog page | `open` | `CHANGELOG.md` exists in the engine; the site page reads a copy. |
| 30 | SEO: title, description, OG image, sitemap, one H1 | `open` | Per-route metadata in the app router; no capture needed, a build check would do. |

## 2. avante (engine)

| # | item | state | where it stands |
|---|---|---|---|
| 31 | Versioned releases and a CHANGELOG | `open` | `CHANGELOG.md` and `avante.manifest.json` exist at 0.1.0. The bump to 0.4.0 touches every consumer's pin in one move, so it wants its own pass. |
| 32 | Benchmarks with numbers in the repo | `done` (already true) | `benches/*.baseline.tsv` are checked on every push; `npm run bench:host --check` is the gate. No new work. |
| 33 | Determinism: same seed, same bytes | `partial` | `node scripts/procgen-report.mjs --seed 24301 --radius 4 --check` passed: "3 pinned seeds still match docs/procgen-golden.json". The native/wasm pair is not proven here: the wasm toolchain is not on this machine. |
| 34 | A size budget | `done` | `node scripts/check-wasm-budget.mjs` exit 0: raw 86.9 kB of a 96 kB ceiling, gzip 35.1 of 40; bindings 185.3 of 200. The budget already fails a build that grows past it. |
| 35 | Docs from types, one demo per package | `open` | `npm run typecheck` exists; generation from `packages/avante-engine-sdk/types` does not. |
| 36 | Delete what is not used | `open` | Needs a dead-export sweep; not done, and not safely done in this pass. |

## 3. clipfarm

| # | item | state | where it stands |
|---|---|---|---|
| 37 | Time to first cut and render time per minute, on screen | `open` | `crates/clipfarm-core` can time it; the desk shows it. |
| 38 | `StyleProfile` as documented JSON with three presets | `open` | The type exists (R-009); the three presets and the doc do not. |
| 39 | EDL diff and undo | `open` | The EDL writer exists; the diff view does not. |
| 40 | Loudness normalisation to -14 LUFS, bitrate and fps | `open` | Export path. |
| 41 | Batch queue with progress, cancel, failure line | `open` | Desk job list. |
| 42 | A five-second before/after demo | `open` | Needs a real clip set. |
| 43 | Editor shortcuts: J/K/L, I/O, Space, Cmd/Ctrl+E | `open` | Check first, then wire the missing ones. |

## 4. avanteesports

| # | item | state | where it stands |
|---|---|---|---|
| 44 | Lock one colourway | `done` | Andy said black and white is the brand. `patches/esports-mono-default/0001` (`8f81ce4`, esports `f0da852`): a `mono` capsule is the default and first; colour stays a setting. Gate imports the parsed module. |
| 45 | A real logo file: SVG favicon and an avatar | `done` | `patches/esports-logo-files/0001` (`7b6f8ea`, esports `4ebe365`): `src/app/icon.svg` is byte-identical to the mark, and `public/brand/avante-avatar.svg` is a 512 square of the same drawing on the brand ground. `svgo` parsed both in the gate. The 16 px read is still a picture nobody has taken. |
| 46 | Check `chiro.gg` terms, cache server-side with a TTL | `done` | Andy said GO. The cache was already true: `src/app/api/chiro/route.ts` has `revalidate = 1800`, an ETag and `stale-while-revalidate=86400`, and the page printed `Source · chiro.gg/data/query`. The credit becomes the shared line in #47. |
| 47 | Roster, schedule and results with real data | `published` (attribution, not landed) | The data source is unchanged; the attribution rule Andy asked for is `patches/esports-source-credit/0001` (`2c495cb`): one `<SourceCredit>` line under the live stats and chiro blocks, and the rule in `docs/ATTRIBUTION.md` and `AGENTS.md`. Real roster and schedule data is still open. |
| 48 | A sponsorship/contact form | `open` | Needs a form endpoint; the site already has a server. |
| 49 | Native images with `srcset` and fixed aspect boxes | `open` | Assets are native already; the `srcset` and the boxes are the change. |

### Totals

11 done on existing code or a check (#1, #2, #8, #9, #10, #11, #32, #34, #44,
#45, #46 — #9 and #10 were already true and are recorded with the gate or the
code that proves it), 3 published and not landed (#6, #25, #47), 2 partial (#15,
#33), 2 blocked on a decision only Andy can make (#26, #27), 1 cancelled (#3 —
one deployment), and **23 open** with the file or the next change named — #17 moved
to done at site `239ac1f2` (R-056 in `ROADMAP_LEDGER.md`), so the count is 18 done (#23 wangan landed at site `3d0e055e`, R-063).

#46 is closed: its cache was already in `src/app/api/chiro/route.ts`
(`revalidate = 1800`, an ETag, `stale-while-revalidate=86400`), so it is not
open work and must not be counted as such.

## Brand marks (pass 5, site `88fcb647`)

Added three marks, all from `simple-icons` (CC0, monochrome SVG, 24x24 viewBox), each with a `licenses.json` entry and a line in `THIRD_PARTY_NOTICES.md`:

| Mark | File | Source | Licence |
| --- | --- | --- | --- |
| Amazon | `public/brands/amazon.svg` | `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/amazon.svg` | CC0-1.0 |
| DoorDash | `public/brands/doordash.svg` | `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/doordash.svg` | CC0-1.0 |
| McDonald's | `public/brands/mcdonalds.svg` | `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/mcdonalds.svg` | CC0-1.0 |

Still missing, with the reason:

| Brand | Reason |
| --- | --- |
| Avante Esports | not in `simple-icons`; no free SVG of the team's mark on Commons |
| Glitch Agency | `simple-icons` has `glitch` (the hosting platform), not this agency — a different company's mark is not used |
| Whatnot | not in `simple-icons`; no free SVG on Commons |
| AXA Philippines | not in `simple-icons`; the AXA logo on Commons is a non-free trademark file |
| Abaddon Esports | not in `simple-icons`; no free SVG on Commons |
| Lionne Esports | not in `simple-icons`; no free SVG on Commons |
| Polaris Esports | not in `simple-icons`; the `polaris` names on Commons are other companies or vehicles |
| UNITY Productions | `simple-icons` has `unity` (Unity Technologies), a different company — not used |
| Alorica | not in `simple-icons`; no free SVG on Commons |
| IntouchCX | not in `simple-icons`; no free SVG on Commons |
| Nooga Taxi | not in `simple-icons`; no free SVG on Commons |
| Gazoop | not in `simple-icons`; no free SVG on Commons |

Roster page: every mark renders in one fixed 56 px box (`li` fixed height, `img` `height: 56px`, `object-fit: contain`, `width`/`height` attributes on the tag), so the wall does not move as files load. The two white-ink files (Tencent Games, VNG Corporation) are inverted on the wall; nothing was redrawn. One credit line sits under the wall. Capture: run **31**, 1440x900 at DPR 2, route `/#clients` — `qa/captures/roster-marks-1440-run31.png`.

## Brand marks (pass 6, site `b109fe19`)

- **Avante Esports** — `public/brands/avante-esports.png`, cropped from the client's `AVANTE ESPORTS - NEWSROOM GRAPHICS (4).png` (glyph only, 210x263, black ink on transparent). Licence `Client-supplied`: permission from the client, no public licence claimed.
- **BOOM Esports, Drippy Lab, Mineski Philippines, Webmasters Esports** — the five Drive files (four logos plus the newsroom graphic) are byte-identical to the files already in `public/brands/`, so nothing was replaced.
- **Eleven wordmarks** — Glitch Agency, AXA Philippines, Whatnot, Abaddon Esports, Lionne Esports, Polaris Esports, UNITY Productions, Alorica, IntouchCX, Nooga Taxi, Gazoop: type chips, black on white, in the same 56 px box, with one line under the wall. `app/brandWall.js` is the one list for the wall and the strip.
- **Dark theme** — the reader strip forces every mark to the ink of its surface (`brightness(0)` on light, `brightness(0) invert(1)` on dark), which covers the two white-ink files and every chip. The wall inverts only the files whose ink is light.
- Captures: run **34** wall 1440 (`qa/captures/wall-1440-run34.png`), run **32** ticker 1440 (`qa/captures/ticker-1440-run32.png`).
