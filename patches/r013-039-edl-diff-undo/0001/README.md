# R-013 #39 — EDL diff and undo (patch set 0001)

Base: `18cda1746` (auto-build commit after the R-138 claim)
Claim: `88ca8b54d`
Content head: `c9c844be8`

Patch: `0001-edl-diff-undo.patch` (git diff --binary, 26 files, +2050 / -29;
non-embedded 20 files, +1483 / -16). Lines cannot be halved without dropping
required screens or tests: the new module is 467 lines, its types 113 lines
and its tests 414 lines; the rest wires the runner, host/CLI, Desktop panel,
Ava job/API and docs/embedded.

## What it adds

- `packages/avante-engine-sdk/src/edl.js` (`./edl` export,
  `types/edl.d.ts`): `normalizePlan` reads edit-plan-v1 (`shots[]`,
  `captions.cards`, `profile`, `audio`, `output`), clipfarm project JSON
  (`clips[]` with `start`/`end`, `title`, `caption`, `hashtags`, `settings`)
  and `cuts[]`. `diffPlans` prints plain lines such as
  `cut 3: 00:12.4-00:18.0 -> 00:12.4-00:16.9`, `cut 4 removed`,
  `cut 5 added: 00:45.0-00:50.0`, caption/title/field changes and
  `no changes`. Volatile fields (`exports`, `qa`, `updated_at`, `stages`,
  `transcript`) do not count as plan changes.
- `createEdlHistory({ limit = 20 })`: whole-plan snapshots. A no-op change adds
  no step, a new edit clears redo, the oldest step drops past `limit`, `undo`
  and `redo` restore the stored plan JSON exactly, and `state()`/`restore()`
  persist across processes.
- `scripts/lib/video-runner.mjs` reports ingest and any later step whose
  `${clipfarmHome}/projects/<id>.json` text changed through `ctx.plan`.
  `createVideoHost` persists history in `~/.avante/video/plan-history.json`,
  exposes `edl` (`show`, `diff`, `undo`, `redo`, `state`), and writes the
  restored plan JSON back to the project file on undo/redo.
- CLI `scripts/ava-video.mjs plan [show [file]] | diff [a.json] [b.json] |
  undo | redo`; done/status/cancel print plan diff lines and
  `plan: N changes · undo: label (N steps) · redo: none`.
- Ava job/status/API carry `plan`, `planLine`, `planDiffLines`;
  `videoJobLine` appends the plan line. Desktop
  `desktopView({ videoJobs }).pipeline` carries diff lines and undo/redo
  state, and `examples/ava-desktop` draws `#pipeline-diff` in the
  **Clip pipeline** card.

## Checks

- `node --test scripts/test-edl.mjs scripts/test-video-edit.mjs scripts/test-clipfarm-sunset.mjs scripts/test-ava-parity-7-desktop.mjs` — 47/47
- `npm run typecheck` — exit 0
- `node scripts/build-embedded.mjs --check` — pass
- `node scripts/api-types-doc.mjs --check` — pass
- `node scripts/check-clipfarm-sunset.mjs` — pass
- `node scripts/check-tracker.mjs` — 136 rows, 0 faults

## Apply

```sh
git apply --binary patches/r013-039-edl-diff-undo/0001/0001-edl-diff-undo.patch
```

## Invariants proved

- Diff prints added/removed/changed plain lines and equal plans print
  `no changes` (edit-plan-v1, clipfarm project JSON, volatile-only no-op).
- Bounded undo/redo restores the exact previous plan: 30-run property test over
  12 random 1–6 cut plans with limit 5, including no-op edits, redo clearing
  and history floor.
- Pipeline plan changes are captured from the real project JSON file, persist
  in `plan-history.json`, and CLI `plan undo`/`plan redo` restore the project
  JSON exactly after the process exits.
- Plan diff and undo state show on the Ava job line and the Desktop pipeline
  card/preview.

No bug fix from an earlier pass; therefore no fail-before/pass-after bug test.

## Limits

No speed target and no speed claim. In this VM there is no clipfarm binary,
ffmpeg, ffprobe or native renderer; diff/undo ran over real plan JSON fixtures
and the child-process runner/CLI ran against a fake clipfarm that wrote and
modified a real project JSON file. No real video render, browser session or
model preset change; nothing was pushed to the retired clipfarm repo and no
`shycodelix-site` file was touched.
