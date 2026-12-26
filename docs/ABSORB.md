# Absorb pass notes (46 links, 2026-12-15)

The full row-by-row record is in [ABSORB-LEDGER.md](ABSORB-LEDGER.md), generated
from `registry/absorb-ledger.json`. `registry/absorb-candidates.json` holds the
fonts, icon sets and capture/generative tools that wait for a bundle-size check.

## What was built

- **Panel model** — `packages/avante-engine-sdk/src/panel.js`: tool-call cards
  (timer, status, escaped HTML) and a yes/no approval inbox with undo for
  approved items marked undoable and reopen for denied items; `approvalAction`
  dispatches every rendered button to its state transition. Modes follow
  openai/codex: `suggest`, `auto-edit`, `full-auto`. Site UI patch:
  `patches/absorb-repos/0001/`.
- **Ava bot inbox** — `scripts/bot-task.mjs` adds an inbox item and bot text
  (`Reply yes or no.`) to a waiting owner choice; `yes`/`no` parse through
  `parseApprovalReply`. Waiting reports stay one line with one `?`.
- **Plugin manifests** — seven `plugins/<id>/.codex-plugin/plugin.json` files
  match the runtime plugins in `packages/avante-engine-sdk/src/plugins/index.js`
  and the openai/plugins folder shape. `plugin-manifest.js` validates them.
- **Skills** — 16 absorbed skills under `skills/absorbed/<name>/SKILL.md`, added
  to `registry/skills.json` (`source: "absorbed"`). `scripts/skill-route.mjs`,
  `scripts/bot-task.mjs` and `scripts/heartbeat.mjs` call the same `pickSkills`
  router. One request gets one or two skills (`MAX_SKILLS_PER_REQUEST = 2`).
- **Local whisper** — `whisper.js` converts local segments to SRT/VTT/text;
  `scripts/whisper-worker.mjs` runs a local whisper.cpp binary and local model,
  with no API key and no network call.
- **Game studio loop** — `game-studio.js`: design → build → playtest → capture
  (evidence required to close playtest/capture), local top-10 high scores, then
  next game.
- **OG cards** — `og-cards.js` and `scripts/og-card.mjs` write 1200×630 HTML/SVG
  cards on the server with no browser dependency. snapdom and takumi stay
  candidates.

## External optional tools (not in this MIT tree)

- `wrong-nebula/sculta` (GPL-3.0): optional external CLI/MCP process.
- `ahujasid/mcp-for-blender` (GPL-3.0): optional external MCP process.
- `nevertoday/world-traditional-colors` (GPL-3.0): dev-only colour name/value
  reference; no GPL data vendored.
- `openai/shap-e` (MIT but heavy): offline CPU/Colab asset pipeline note only;
  no weights, no paid API.
- `nidorx/matcaps` and `gsap` (no LICENSE file at the pinned commit) and
  `remotion-dev/remotion` / Figma plugin terms (restricted): ideas or link only.
- `three.js`: existing dependency; no upgrade or speed claim without a measured
  bundle/perf before/after.

## Candidates and bundle gate

Icons: `pqoqubbw/icons`, `itshover/itshover`, `basmilius/meteocons`,
`lobehub/lobe-icons`, `pheralb/svgl`. Fonts: `arrowtype/recursive`,
`0xType/0xProto`. Tools/3D: `zumerlab/snapdom`, `kane50613/takumi`,
`originalankur/maptoposter`, `sparkjsdev/spark`, `css-doodle/css-doodle`,
`cartesiancs/map3d`, `gkurt/tegaki`. All are `adopted: false` and
`measuredBytes: null`. `validateCandidates` rejects any adoption with a missing
or over-budget measurement, or a non-permissive licence.

## Rules check

1. **Speed.** No absorb piece claims a speedup. The ledger's `speed` field says
   "not about speed" or "bundle-size gate, no speed claim" on every row. No
   before/after speed numbers were measured.
2. **Delete where safe.** No existing working code was deleted. New code adds
   the pieces above; the site patch adds 120 lines (+84 JS, +36 CSS). The
   change cannot be halved: the panel inbox, cards, whisper worker, game loop,
   skill texts, manifests and ledger are each separate built pieces. The bot
   integration is 43 lines; the router fix is 7 lines. The site patch is 120
   lines; splitting cards from inbox would save no lines.
3. **Bug fixes and property tests.**
   - Router ignored `limit > 2`: property test in `scripts/test-absorb.mjs`
     tries 100 registries and limits 0–9; old code returned more than two.
   - Normalized plugin manifest with no `skills` failed to re-validate:
     property test re-validates every valid manifest and rejects 100 broken
     mutations.
   - `plugin-manifest` rejected `mcp: null` from `manifestFromRuntimePlugin`:
     fixed and covered by the seven-plugin test.
   - `og-card.mjs` main guard compared `basename` to a full path so the CLI did
     nothing: fixed; CLI test fails on the old guard.
   - Also property-tested: candidates never adopt over budget / unmeasured /
     restricted; timers never go backwards; approval decisions change only by an explicit undo or reopen; cue
     splitting keeps words and monotonic times; high scores stay sorted/top 10;
     OG titles cannot inject markup.
4. **Invariants.**
   - Plugin manifests validate: `scripts/check-absorb.mjs` and the seven-plugin
     test check every manifest against its runtime descriptor.
   - Licence ledger has one row per link and one row per copied repo, with a
     unique path per copied file: `validateAbsorbLedger` + `copiedRepos`.
   - No paid or GPL file in the MIT tree: restricted links have `copied: []`,
     no restricted licence is in `licenses.json`, and check-absorb verifies each
     absorbed skill's licence/commit against its ledger row.
   - Skills router returns one or two skills per request: `MAX_SKILLS_PER_REQUEST`
     cap and the 100-case property test.

## Final licence decisions (R-140, 2026-12-18)

These are final for this repository:

- **helio-sequencer (GPL-3.0)**: stays reference-only, not vendored. No
  `vendor/helio-sequencer` tree, vendor-registry row or licence entry; the
  audio lookup does not carry its data.
- **BespokeSynth**: stays reference-only, link only. No font-free subset; do
  not build one. No vendor tree, vendor-registry row or licence entry.
- **vendor/pentest-builder (GPL-3.0, opt-in)**: keep it as it is, whole in its
  own folder (`vendor/pentest-builder` with its own `LICENSE` and provenance)
  as an opt-in part. Do not edit it, do not copy it into MIT files, do not
  remove it. `test-absorb-pentest-builder.mjs` guards whole-tree integrity,
  opt-in default and the no-copy rule.
