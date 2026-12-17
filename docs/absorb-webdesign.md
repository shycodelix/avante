# Absorb — web design and creative-tool sites (links 92–109)

R-131 pass for Shy's site, the Desktop OS, Ava's design and artifact tools and
motion pieces. `shycodelix-site` is not touched. Chunk C is not redone. Every
site was checked for free/open-source parts first; only free code or reusable
ideas are taken. No paid plan, subscription, Pro tier, card sign-up or paid API
call is used.

Result: **7 whole vendor trees**, **11 idea-only sites** with no code, 109
ledger rows, 43 vendor repos, 37 whole trees and 88 licence entries.

## Sites

| # | Link | Site | Status | Licence | URL / pinned commit | Reason / free part |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 92 | ascii-magic.com/ascii | Vendored | MIT | https://github.com/kailashsr38/ascii-magic-art @ `b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1` | Whole tree in `vendor/ascii-magic-art`; hosted editor, Pro effects, 4K and AI credits stay out. |
| 2 | 93 | backgrounds.supply/tools/animated | Idea only, no code | NOASSERTION | https://backgrounds.supply/tools/animated-background | Freemium/closed maker, no official repo. Free 1080p output is not an open licence. |
| 3 | 94 | whirrls.com | Idea only, no code | NOASSERTION | https://www.whirrls.com/ | Paid illustration pack; free Figma preview is not an open licence. |
| 4 | 95 | profiles.gallery | Idea only, no code | NOASSERTION | https://profiles.gallery/ | Closed source, no repo; gallery assets stay each company's IP. |
| 5 | 96 | designbookmark.com | Idea only, no code | NOASSERTION | https://designbookmark.com/ | Closed source; companion list has `Other/NOASSERTION` and unverified official status; Pro paid. |
| 6 | 97 | neaticons.com | Idea only, no code | NOASSERTION | https://neaticons.com/ | Icons proprietary; MIT npm CLI has no public GitHub repo or pinned commit. |
| 7 | 98 | shotreel.app | Idea only, no code | NOASSERTION | https://shotreel.app/ | Closed freemium, no repo. |
| 8 | 99 | refero.design | Vendored | MIT | https://github.com/referodesign/refero_skill @ `89174b88275f271584e65c6ee121252de818e5a8` (master) | Whole tree in `vendor/refero-skill`; paid screen library and hosted MCP stay out. |
| 9 | 100 | vibrant.design | Vendored | MIT | https://github.com/aceternity/vibrant-plugin @ `50b78da6c4b901f02e4ced165dd889cbbe9a1b4a` | Whole tree in `vendor/vibrant-plugin`; gallery content stays out. |
| 10 | 101 | inspicado.com | Vendored | MIT | https://github.com/inspicado/skills @ `5349506e7fae2178a90ee6159a7d957cc962a792` | Whole tree in `vendor/inspicado-skills`; hosted MCP is not called. |
| 11 | 102 | readymag.com | Idea only, no code | NOASSERTION | https://github.com/readymag/readymag.github.io @ `4b34ae173f3d74c2392edbd580231c8201f5d462` | Editor closed; public org repo has no licence file. |
| 12 | 103 | sceneries.ai | Idea only, no code | NOASSERTION | https://www.sceneries.ai/ | Closed/paid image generation, no repo. |
| 13 | 104 | premotio.com | Idea only, no code | NOASSERTION | https://premotio.com/ | Proprietary terms forbid copying; no repo. |
| 14 | 105 | dotforge.vercel.app | Idea only, no code | NOASSERTION | https://dotforge.vercel.app/ | Free closed source, no licence file and no repo. |
| 15 | 106 | toolcraft.sh | Vendored | MIT | https://github.com/pixel-point/toolcraft @ `1c9e240c3487d9d8f70765d785f85b473235fb92` | Whole tree in `vendor/toolcraft`; dependencies are not installed here (30,092 files / 637,061,122 bytes). |
| 16 | 107 | dialkit.dev | Vendored | MIT | https://github.com/joshpuckett/dialkit @ `cb3eddeca28f1116dafeec4dab97700f37f13d07` | Whole tree in `vendor/dialkit`; dev-only control panel kept as a part. |
| 17 | 108 | slidshift.com | Idea only, no code | NOASSERTION | https://slidshift.com/ | Proprietary terms ban copying/scraping; no repo. |
| 18 | 109 | ideogram.ai | Vendored | Apache-2.0 | https://github.com/ideogram-oss/ideogram4 @ `990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2` | Whole tree in `vendor/ideogram4`; **non-commercial weights are gated on Hugging Face and are not downloaded or used**; hosted plans/credits stay out. |

The 11 idea-only rows use the zero commit sentinel `0000000000000000000000000000000000000000` when there is no official repo, `spdx: NOASSERTION`, and null licence fields; readymag records its public repo commit with no licence file. None has a vendor folder, a copied asset or a licence entry.

## Design notes for idea-only sites (Avante-owned docs only, no code/assets)

- **backgrounds.supply/tools/animated** — preset animated background picker. Each preset card previews the motion and offers a copyable embed panel (HTML, script and React tabs); saved, shuffle and inspire controls sit beside the grid. Reusable idea: our `ANIMATED_BACKGROUNDS` presets with one embed snippet; keep every animation running.
- **whirrls.com** — a long, continuously moving wordmark marquee above a dense sticker grid gives a playful editorial section. Reusable idea: an oversized type marquee and a small sticker grid; do not copy the paid illustrations.
- **profiles.gallery** — gallery views for compact, names and saved; sort and shuffle; density and light/dark toggles; copy logo or banner buttons; one sponsor slot. Reusable idea: view-mode tabs and density controls for any avatar/page gallery.
- **designbookmark.com** — Free/Freemium/Paid filter chips above motion component cards, each with a prompt/copy-code panel and token preview. Reusable idea: licence filter chips and prompt-plus-code cards; motion components are not copied.
- **neaticons.com** — one 24px icon grid with a style switcher and one-click SVG copy. Reusable idea: a single-size icon grid with copy feedback; our icon geometry is original and independent.
- **shotreel.app** — template-first motion: pick a seamless loop template, set aspect preset (16:9, 4:3, 1:1, 4:5, 3:4, 9:16), loop length and fps, render client-side. Reusable idea: fixed aspect/fps pickers around a small set of loop templates.
- **readymag.com** — free-form canvas with separate desktop/tablet/mobile layouts, customizable grids, scroll effects, font and Unsplash pickers and templates. Reusable idea: per-breakpoint layout modes and a grid overlay in an editorial canvas.
- **sceneries.ai** — search by hex colour, mood and model; palette copy-all; prompt shown beside the result; licence badges. Reusable idea: colour-first filtering and a visible prompt/licence pair for generated assets.
- **premotio.com** — scroll-to-open editor, guest local mode, preset hover preview, aspect ratio/fps pickers and an export format matrix. Reusable idea: progressive scroll entry and a compact export matrix.
- **dotforge.vercel.app** — collapsible control groups, reset to defaults, Inspire randomise, saved presets, embed HTML export and a dither pattern selector. Reusable idea: grouped controls with reset/randomise and embed export.
- **slidshift.com** — clipboard-first copy slide flow, category gallery and read-only MCP tool shape (`search_slides`, `get_slide`, `fill_slide`, `search_decks`, `get_deck`). Reusable idea: copy-first slide actions and a read-only search/fill API shape; no text or slide copied.

## Wiring (Avante-owned code; no vendor file copied)

- `packages/avante-engine-sdk/src/web-design-tools.js` (also exported as `@avante/engine-sdk/web-design-tools` and from the barrel, with `types/web-design-tools.d.ts`):
  - 18 `DESIGN_SITES` records (status, licence, repo, full commit, URL, idea/reason), 11 `designNotes()` entries and `designSiteLine()`.
  - 7 `WEB_DESIGN_PARTS` records, `WEB_DESIGN_PART_IDS`, `webDesignPartLine()`, `webDesignPartStatus()` and `webDesignStatusLines()`. Every part is local and needs no key: `"<id>: ready; no key needed"`. Unknown ids return one plain line and never throw.
  - Dial/knob controls: `dialErrors`, `normalizeDial`, `dialAngle`, `dialStep`, `dialFromPointer`. Angle runs −135° to +135°, values snap to `step` and clamp to `[min,max]`; bad config throws a clear message.
  - ASCII studio: own compact 3×5 font (A–Z, 0–9, common punctuation, space, `?` fallback), `textToAscii` with selectable ramp/invert/max length and `asciiStudioHtml` with HTML escaping.
  - Animated backgrounds: 4 presets (`aurora-orange`, `grid-drift`, `halftone-sweep`, `orange-scan`), `animatedBackgroundCss` and `animatedBackgroundHtml`, in black/white/orange. Every preset emits `@keyframes` and `animation:`; no reduced-motion query or off switch exists.
  - Icon set: 8 original 24px SVGs (`ICON_SET`), `iconSvg` with bounded sizes (16–96) and escaped optional title, `iconGridHtml`.
  - Slide/deck patterns: 5 `SLIDE_PATTERNS` (`cover`, `split-proof`, `tier-cards`, `timeline`, `next-step`) and `slidePatternHtml` with escaped content.
  - `renderDesktopControlsHtml`: self-contained Desktop OS controls page with animated background, range dial, ASCII specimen, icon grid and slide patterns. No script, no external stylesheet/font and no reduced-motion rule. `MOTION_POLICY` states motion stays on everywhere.
- `scripts/ava-webdesign.mjs` (`npm run webdesign -- ...`): offline `status`, `parts`, `sites`, `notes`, `part <id>` / `check <id>`, `site <id>`, `controls`, `ascii <text>` and `desktop --out <controls.html>`. No network call and no vendor app launched.

## Invariants and proofs

| Invariant | Proof |
| --- | --- |
| Licence gate before copying | `scripts/test-absorb-webdesign.mjs` checks links 92–109 exact repo/URL/full commit/SPDX/licence URL/bytes/sha256 offline, permissive licences for the 7 vendored repos, idea-only rows with `NOASSERTION` and null licence fields, and generated `docs/ABSORB-LEDGER.md` equality. `scripts/test-absorb-proposal-chunk-c.mjs` and `scripts/check-absorb.mjs` cover all 109 rows. |
| Every absorbed repo has its own licence file and pinned commit | `validateVendorRegistry`, `verifyRepo` on the 7 new trees and `verifyVendorRepos` over all 43 repos fail on any changed/missing file, licence hash or provenance line. Counterexamples: a short commit, a missing/unknown licence and a mutated licence hash are rejected. |
| Whole trees, never edited | The 7 new manifests (including all 30,092 toolcraft files) are git-tracked under `vendor/<name>`, include `AVANTE-PROVENANCE.md`, original licence and Q: `.gitignore`; `vendor-agents.mjs --check` passes 43 repos. |
| MIT files contain no vendor code | `findVendorCopyFaults` over all 43 vendor folders returns `[]`; a temp-root counterexample with a copied vendor file returns one fault. `web-design-tools.js` is independent original code; no vendor code or asset is pasted. |
| Untouched sites leave no code behind | The 11 idea-only rows have no `vendor/<id>` folder, no licence entry, no manifest and no copied files; their notes live only in this Avante-owned doc and the site metadata. |
| Controls stay on and safe | Deterministic tests cover dial bounds/snap/pointer angles, ASCII ramp/escape/length limits, background duration bounds and keyframes, icon size bounds/title escaping, slide content escaping and no `prefers-reduced-motion` or `animation: none` in any emitted CSS/page. `renderDesktopControlsHtml` has no `<script>`, `<link>` or external asset reference. |
| Free access only, no keys | All 7 parts need no key; `status` prints 7 plain `ready; no key needed` lines; unknown part/site lines never throw; CLI is offline; no hosted MCP/model/API is called. |
| Non-commercial weights excluded | `vendor/ideogram4/model_licenses/LICENSE-IDEOGRAM-4-NON-COMMERCIAL` is kept as upstream notice only; no weight files are present; docs and ledger record that gated non-commercial weights are not downloaded or used. |

## Checks run

- `node scripts/check-absorb.mjs` — 109 ledger rows, 16 copied rows, 15 candidates, 7 plugin manifests, 43 whole vendor repos, 87 vendored skills, all checks passed.
- `npm run check:absorb` — 73 tests, 73 pass, 0 fail (includes the new web-design test and updated counts: 109 links, 37 whole trees, 43 repos, 88 licences).
- `node scripts/test-parts.mjs absorb` — 116 tests, 116 pass, 0 fail in 582.3s.
- `node --test scripts/test-absorb-webdesign.mjs` — 8 tests, 8 pass.
- `node scripts/absorb-ledger.mjs --check` — 109 rows match generated doc.
- `node scripts/check-licences.mjs --media` — 88 entries, all on the allowed list.
- `node scripts/notices.mjs --check` — 88 entries, markdown matches `licenses.json`.
- `node scripts/vendor-agents.mjs --check` — 43 repos whole, every file matches its pinned sha256 manifest.
- `npm run typecheck` — pass; `node scripts/build-embedded.mjs --check` — embedded copy matches the SDK source.

## Removed vs added lines

No existing feature code was deleted; this pass is additive (one new SDK
module, one CLI, one test and docs) plus regenerated registry/licence data and
count updates. Halving is not applicable to the additive control module because
each control is its own required part; toolcraft alone is 637 MB of the
whole-tree vendor addition and cannot be split without breaking the whole-tree
rule. Exact `git diff --numstat` totals for vendor vs non-vendor files are
reported in the handoff.
