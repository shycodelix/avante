# Queued absorb — web design and creative-tool sites (R-131, links 92–109)

Pass for Shy's site, the Desktop OS, Ava's design and artifact tools, and
motion pieces. `shycodelix-site` is not touched. Chunk C is already landed.

Rules: check every site for free/open-source parts first. Take only free code,
free assets or reusable ideas. No paid plan, subscription, Pro tier or paid
licence. A site with no free/open-source code is recorded as **idea only, no
code** with the reason. An open-source repo passes the licence gate first and
is kept whole under `vendor/<name>` with its licence, provenance and pinned
commit. No vendor code goes into Avante's MIT files and no file under `vendor/`
is edited. Free access only: no buying, card sign-up or paid API calls. Motion
stays on everywhere.

| # | Link | Site | Status | Reason / free part |
| --- | --- | --- | --- | --- |
| 1 | 92 | ascii-magic.com/ascii | Vendored | `kailashsr38/ascii-magic-art` MIT `b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1`; free pieces/editor library. Hosted Pro modes, 4K and AI credits stay out. |
| 2 | 93 | backgrounds.supply/tools/animated | Idea only, no code | Freemium animated-background maker; no official repo. Free 1080p output is not an open licence. Note: preset picker and embed panel. |
| 3 | 94 | whirrls.com | Idea only, no code | Paid illustration pack; free Figma preview is not an open licence. Note: wordmark marquee and sticker grid. |
| 4 | 95 | profiles.gallery | Idea only, no code | Free to browse, closed source, no repo. Note: gallery view modes and density toggles. |
| 5 | 96 | designbookmark.com | Idea only, no code | Closed source; companion list has `Other/NOASSERTION` and unverified official status; Pro paid. Note: filter chips and motion cards. |
| 6 | 97 | neaticons.com | Idea only, no code | Icons proprietary; MIT npm CLI has no public GitHub repo or pinned commit. Note: 24px grid and copy-SVG flow. |
| 7 | 98 | shotreel.app | Idea only, no code | Closed freemium; no repo. Note: seamless loop templates and aspect/fps pickers. |
| 8 | 99 | refero.design | Vendored | `referodesign/refero_skill` MIT `89174b88275f271584e65c6ee121252de818e5a8` (master). Paid screen library and hosted MCP stay out. |
| 9 | 100 | vibrant.design | Vendored | `aceternity/vibrant-plugin` MIT `50b78da6c4b901f02e4ced165dd889cbbe9a1b4a`. Gallery content stays out. |
| 10 | 101 | inspicado.com | Vendored | `inspicado/skills` MIT `5349506e7fae2178a90ee6159a7d957cc962a792`. Hosted MCP is not called. |
| 11 | 102 | readymag.com | Idea only, no code | Editor is closed; public org repo `readymag/readymag.github.io` at `4b34ae173f3d74c2392edbd580231c8201f5d462` has no licence file. Note: free-form canvas, per-breakpoint layouts, grids, scroll effects. |
| 12 | 103 | sceneries.ai | Idea only, no code | Closed/paid image generation; no repo. Note: hex/mood/model search, palette copy, prompt beside result. |
| 13 | 104 | premotio.com | Idea only, no code | Proprietary terms forbid copying; no repo. Note: scroll-to-open editor, guest local mode, export matrix. |
| 14 | 105 | dotforge.vercel.app | Idea only, no code | Free closed source; no licence and no repo. Note: collapsible control groups, reset/randomise, presets, embed export. |
| 15 | 106 | toolcraft.sh | Vendored | `pixel-point/toolcraft` MIT `1c9e240c3487d9d8f70765d785f85b473235fb92`; whole starter/UI library. Dependencies are not installed here. |
| 16 | 107 | dialkit.dev | Vendored | `joshpuckett/dialkit` MIT `cb3eddeca28f1116dafeec4dab97700f37f13d07`; dev-only slider/knob/spring control panel. |
| 17 | 108 | slidshift.com | Idea only, no code | Proprietary terms ban copying/scraping; no repo. Note: clipboard-first slide and read-only MCP tool shape. |
| 18 | 109 | ideogram.ai | Vendored | `ideogram-oss/ideogram4` Apache-2.0 `990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2`; code and docs only. Non-commercial weights are gated on Hugging Face and are not downloaded or used; hosted plans/credits stay out. |

## Deliverables

- `vendor/{ascii-magic-art,refero-skill,vibrant-plugin,inspicado-skills,toolcraft,dialkit,ideogram4}` — whole trees with original licence, provenance, manifest and pinned commits.
- Ledger rows 92–109 in `docs/ABSORB-LEDGER.md` and `registry/absorb-ledger.json`; 7 vendor entries in `registry/vendor-repos.json`; 88 licence entries; regenerated notices and embedded copy.
- Avante-owned `packages/avante-engine-sdk/src/web-design-tools.js`, types, `scripts/ava-webdesign.mjs` and `npm run webdesign` for dial/knob, ASCII studio, animated backgrounds, 24px icon grid, slide patterns and a self-contained Desktop OS controls page.
- `docs/absorb-webdesign.md` with a table of all 18 sites and design notes for the 11 idea-only sites (no code or assets copied).
- `scripts/test-absorb-webdesign.mjs` proving the licence gate, whole-tree manifests, no-copy guard (with counterexample), untouched idea-only sites, status lines without keys, deterministic controls, HTML escaping and motion staying on.
