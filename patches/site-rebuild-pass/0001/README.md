# 0001 — The whole site, in the reference's editorial structure

Consumer: `shycodelix/shycodelix-site` at **`3076645`**. Patch: `site-rebuild.patch`.
Files: 49 (10 share cards, 36 modules, 2 sheets).

The site now reads as one design from end to end, absorbed page by page from
`yanxinzhang.com` as measured on 2026-12-11 and mapped onto Andy's own record.

## What changed

- **Four-corner quick nav** (`components/CornerBars.js`, `app/editorial.css`),
  mounted in `app/layout.js` on every route: two fixed 64 px bars, top and
  bottom, `left: 0; right: 0`, `z-index: 3`, both `mix-blend-mode: difference`.
  Each carries `shy*`, `work`, `about`, `lab`. Every target is at least 44 px
  tall. `lab` opens the Desktop OS at once in an overlay: no menu, no
  intermediate route, Esc or Close back to the page, the frame kept mounted so
  the desk's session survives. The overlay is skipped on `/os/desktop` itself.
- **Home** (`app/creator.js`): the kinetic word-row statement
  (`components/CreatorStatement.js`, transform and opacity only, reduced motion
  respected, the words no-space joined and closing on one short line), then
  `featured work*` as index rows with a `Case Study` link and the four-lane
  filter links, `what i do*` with Andy's exact `(01.01)`–`(03.06)` names,
  the reels showcase, `clients*` with one small line under the heading and the
  twenty-one names, `got a project in mind?` / `let's talk` with the three
  booking triggers, and the `SHY* /26` stamp. The old marketing blocks and the
  old header bar are gone.
- **`/about`** (`app/about/page.js`, `data/resume.js`): `Hi,` / `I'm` /
  `Adam.` as word rows, the profile line, the three labelled sections
  (`craft (01)`, `rosters (02)`, `presence (03)`) with the empty `(04)`–`(08)`
  slots, the dated record with Andy's exact titles and dates, the portraits at
  the resolution the archive holds, and the same closing block.
- **`/work`** (`app/work/rows.js`, `WorkIndex.js`, `page.js`): text rows —
  name, client, tags, `Case Study` — with the filter `Video Edits`,
  `Talent Management`, `Creator Drops`, `Live / Events`, held in `?lane=`.
  Thirteen rows as Andy listed them, plus the three studies the record already
  held, so no page is orphaned.
- **`/work/<slug>`** (`app/work/[slug]/page.js`, `CaseStudy.js`): one route for
  every study with `generateStaticParams`, the huge title with a ghost repeat,
  the `(PM01)` code chip, the `Client` line, one paragraph, tag chips, the media,
  the `next` project and the `SHY* /26` stamp. A study with no archive frame
  draws a typographic plate instead of borrowing another org's photograph.
- **Nine new studies** (`app/work/more-studies.js`) so every row has a page:
  AcadArena, Abaddon, Lionne, Polaris, Drippy Lab, Glitch Agency, AXA, clipfarm,
  Reels and Shorts. Every paragraph is written from the record; a project with no
  number carries a `(fill: numbers)` marker, never an invented metric. Cards:
  `scripts/draw-cards.mjs`, `lib/cards.js`, nine `opengraph-image.js` routes.
- **The room** (`components/creator-room/layout.js`, `CreatorRoom3D.js`): the
  desk monitor now opens the nested Desktop OS (`/os/desktop/`), the poster opens
  `/about/`, and the pause menu carries a **Hardware & Creator Rig Specs** drawer
  (`PcSpecs`). PSX stays off by default.

## How this was checked

Run in `site-rb`, a worktree cut on 3076645:

- `npm ci` — ok.
- `npm run build:export` (prebuild: licences, content feed, 3D assets, GLB parse,
  room verify; then `next build`) — exit 0, 51 pages.
- `npm run check:export` — ok: 16 case pages, one canonical and one share card
  each, `Article` + `BreadcrumbList` on every study, `ItemList` + breadcrumb on
  the index.
- `npm test` — 476 pass, 0 fail.
- `npm run check:content` — 16 case studies, 4 reels, 22 asset paths.
- `check:components`, `check:design`, `check:deploy`, `check:craft`,
  `check:props`, `check:images`, `check:world:gate`, `check:hud:gate`,
  `check:room`, `design:lint` — ok.
- `tsc -p tsconfig.check.json --noEmit` — clean.
- `git apply --check` on a clean tree of `3076645`, and the patch replays to
  itself.

**Not checked here, and said as such:**

- `check:contrast` and `check:a11y` need a Chromium the sandbox does not have
  (`npx playwright install` is not available), so the contrast sweeps did not run.
- Nothing was looked at. There is no browser in this environment: the bar
  positions, the word-row stagger, the row hovers and the desk overlay are
  unverified pixels. Capture `/`, `/about`, `/work`, one study and `/room` at
  390 and 1440 wide, devicePixelRatio 2, with `lab` open and closed.
- `public/media/` and the Drive portraits (`shycorporate.jpg`,
  `Aseniero.jpg`, `IMG_4795.JPG`, the `.HEIC` set) are not reachable from here;
  the pages keep the verified files in `public/photos/`, and only the 9 brand
  files already in `public/brands/` are drawn as marks. The other names on the
  `clients*` wall stay typographic rather than pointing at a file that is not
  there.
- `INSTAGRAM_ACCESS_TOKEN` is not set here, so no Instagram slot is pinned; the
  section says so on the page and keeps the stored list.
- `/pro` is named in the brief as an existing route; this repo has no `/pro`
  page, and none was added.

## How this was checked (patch)

- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
