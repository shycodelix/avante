# The chrome clearance the 390/1440 read found: an unreadable reader hero, and a room HUD under both bars

Against site `main` **2b9f197**. Publish only: this set was cut from a
working-tree edit and the consumer was not pushed.

Item #4 of this pass was "check the `room` HUD and `/reader-mode` at 390 and
1440". Both were checked on the live site in this chat's browser, at device
`devicePixelRatio` 3, and the check found two faults. This set fixes the two, in
one patch because they are one finding: content drawn under fixed chrome.

## Fault 1 — the reader's hero is ink on ink (critical)

Measured at both widths on `/reader-mode/` with `data-rd-theme="light"`:

| what | computed value |
|---|---|
| `.rd-hero` background | `rgb(17, 17, 16)` — `#111110` |
| `.rd-hero` text (`.rh-lines`) | `rgb(17, 17, 17)` — `#111` |
| `.page` background | `rgb(255, 255, 255)` |

The statement "operations, production, content*" was invisible — a black plate
on a white page with near-black type. The 390 and 1440 captures show exactly
that: the hero band is solid, the heading is not there.

Cause: `app/shy.css` gave the hero `background: var(--paper)`, and `--paper` is
the shared sheet's token — `var(--n-900)`, the dark surface — which never follows
the reader's own surface. The reader's light theme sets `--rd-paper: #f7f7f4` and
`--rd-ink: #111`; every other reader section already paints with `--rd-paper`,
so only the hero stayed dark while its type went light-theme.

Fix: one token, `background: var(--rd-paper)`, so the hero follows the reader in
all three states (no attribute, light, dark) like the rest of the page.

## Fault 2 — the room HUD sits under both fixed bars

`/room` renders the editorial corner bars (`.cb-top`, `.cb-bottom`, fixed, 64 px
tall, `--ed-bar`, z-index 3). Measured at 390:

| element | box (x, y, w, h) |
|---|---|
| `.cb.cb-top` | `0, 0, 393, 64` |
| date line (`Saturday, December 12`) | `98, 26, 197, 19` |
| year (`2026`) | `98, 44, 197, 40` |
| `.cb.cb-bottom` | `0, 788, 393, 64` |
| status line (`Room ready`) | `154, 829, 85, 17` |

So the date and the year's cap height are inside the top bar's 0–64 band, and the
status line is inside the bottom bar's 788–852 band — the shot shows the nav
links running through both. Fix: the four HUD blocks that ride the edges
(`.croom-context`, `.croom-pill`, `.croom-info`/`.croom-pause`, `.croom-load`)
clear `--ed-bar` plus the safe-area inset instead of a bare 6–34 px.

## How to land it

```sh
cd shycodelix-site                      # at 2b9f197 or a descendant
git apply --check patches/site-chrome-clearance/0001/chrome-clearance.patch
git apply         patches/site-chrome-clearance/0001/chrome-clearance.patch
npm run build:export                    # the export gate
npm test                                # the suite, unchanged by this set
```

## What was checked here, and what was not

**Checked, on the live site at 2b9f197 (this chat's browser, full render):**
the computed colours and boxes above, on `/reader-mode/` at 393×852 and
1280×800 and on `/room` at 393×852 with WebGL running; captures saved as
`room-hud-at-390-full-render.jpg`, `reader-mode-at-390.jpg`,
`reader-mode-at-1440.jpg`.

**Not checked:** the fix itself. This machine has no shell, so `git apply`,
`npm test` and the build were not run, and no capture shows the corrected pages.
The claim this set makes is only that the cause is measured and the change is
one token plus four offsets; the proof is the next capture at 390.
