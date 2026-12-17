# absorb-3d-audio/0001 — 19-repo audit and GPL-3.0 licence-gate correction

Base SHA: `0e1ef3fb0f9ae80c2ce20111c8cecf85db5dd18e` (`0e1ef3fb0`, after the R-136 claim).
Content head: `b2bc4ff8abc7af5e0426d42356354ac6579ee8ae` (`b2bc4ff8a`).

Apply from a clean checkout at the base SHA:

```sh
git apply patches/absorb-3d-audio/0001/0001-absorb-3d-audio.patch
```

The patch is 13 MB (binary-safe diff) because it removes the wrongly vendored GPL-3.0
`vendor/helio-sequencer/` tree (983 files, 161,312 deleted lines: 982 upstream
files plus `AVANTE-PROVENANCE.md`). Without that vendor tree the change adds
**322 lines and removes 1,115** across 25 files, including the rebuilt
`packages/avante-embedded/` copies; excluding the embedded copies it is smaller
still. Raw total across 1,008 files: +322 / -162,427. The patch and this README
are not counted. The change cannot be halved: the licence removal, ledger row,
registry and licence cleanup, audio CLI/test update, audit doc, property proof,
short-roadmap update and embedded rebuild are separate required parts. No speed
target and no speed claim.

## What changed

1. **No double absorb** — the 19 game, 3D and audio repos are links 52–70 and
   were already absorbed in R-125 (links 52–63), R-127 (links 64–67) and R-128
   (links 68–70). R-136 copies none of them again and maps every repo with its
   URL, pinned commit, licence and result in `docs/absorb-3d-audio.md`.
2. **GPL correction** — `helio-fm/helio-sequencer` (GPL-3.0) was vendored whole
   despite the pass rule that GPL/AGPL is reference only. This patch removes
   `vendor/helio-sequencer/`, its `registry/vendor-repos.json` row, its
   `licenses.json` entry, its `npm run audio` lookup and its test data
   expectations. Ledger row 66 now has no `vendored`/`optIn`, `copied: []` and
   reference-only `taken`/`skipped` notes. `docs/ABSORB-LEDGER.md`,
   `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js` were regenerated.
   The split is **12 whole permissive vendor parts** and **7 reference-only or
   left-out rows**.
3. **Consolidated audit** — `docs/absorb-3d-audio.md` records the licence gate
   for all 19, what the engine took by kind (world/voxel/WFC, editor tools,
   asset maps, audio catalogue, netcode, Godot CI), the helio fix, invariants,
   checks, absent vendor toolchains and model-weight links. `docs/roadmap.md`
   has the R-136 section and the corrected R-127 helio row; `docs/andrew-rules.md`
   moves the 19-repo item to Done.
4. **Proof** — `scripts/test-absorb-3d-audio.mjs` has four tests: all 19 rows
   appear once with exact pins and the 12/7 split; a fail-before/pass-after
   property checks that no restricted row has a vendor tree, vendor registry
   entry or licence entry (this failed for helio before the fix); no model
   weights are present and helio has no copied audio data; the audit doc names
   every repo. `scripts/test-absorb-chunk-b.mjs` is updated for reference-only
   helio. Other absorb tests had the old vendor count 43 changed to 42.
   `package.json` and `scripts/test-parts.mjs` include the new test.
5. **No model weights, vendor edits, preset changes or outside-repo pushes** —
   weights stay links only; no file under remaining `vendor/` trees was edited;
   the model preset is unchanged; nothing was pushed to `shycodelix/clipfarm`;
   no `shycodelix-site` file was touched.

## Checks run on the feature

- `node scripts/vendor-agents.mjs --check` — 42 repos whole, every file matches
  its pinned sha256 manifest.
- `node scripts/check-absorb.mjs` — 109 ledger rows, 16 copied rows, 15
  candidates, 7 plugin manifests, 42 whole vendor repos, 87 vendored skills,
  all checks passed.
- `node scripts/absorb-ledger.mjs --check` — 109 rows match.
- `node scripts/notices.mjs --check` — 87 entries match.
- `node scripts/check-licences.mjs --media` — 87 entries, 0 media files, every
  licence allowed.
- `node --test scripts/test-absorb-3d-audio.mjs scripts/test-absorb-chunk-a.mjs
  scripts/test-absorb-chunk-b.mjs scripts/test-absorb-chunk-c.mjs` — 30 tests,
  30 pass, 0 fail.
- `npm run typecheck` — pass.
- `node scripts/build-embedded.mjs --check`, `node scripts/bot-status.mjs --check`,
  `node scripts/check-tracker.mjs` — pass.

## Not verified / skipped

- `node scripts/check-avante.mjs` fails on two pre-existing missing files,
  `lib/avante/proposal-tools.js` and `lib/avante/web-design-tools.js`; this
  pass did not remove them.
- Vendor native builds for the 12 whole trees were not run because
  premake/Vulkan, Haxe/Kha/Blender, Unity/.NET, Godot/SCons, JUCE or export
  templates are absent in this VM. They stay `optIn` with build notes; builds
  were skipped, not faked.
- The heavier full `npm run check:absorb` and the unrelated huge-vendor tests
  timed out in this VM; the targeted absorb tests above ran and passed.

## For Andy

- Confirm the reference-only reading for GPL-3.0 in this pass (`helio-sequencer`,
  `BespokeSynth`) and for the existing opt-in GPL `vendor/pentest-builder`
  outside this 19-repo set. The general vendor validator still allows
  `pentest-builder`; R-136 adds the stricter 19-row property without breaking it.
- `BespokeSynth` stays out whole because the Franklin Gothic font licence in
  its tree is unclear; a font-free subset would need a new decision.
- No model weights were downloaded; Bark/Riffusion/Cube/LLaMA-Mesh weights and
  inference dependencies remain manual links and a local lane only.
