# Absorb: networking and Godot CI, chunk C (R-128)

Chunk C of the 19 game, 3D and audio repositories (links 68–70 of
`registry/absorb-ledger.json`). This closes the game, 3D and audio absorb
list: chunk A (links 52–63, R-125), chunk B (links 64–67, R-127) and chunk C
(links 68–70, R-128). Licence first, whole vendor trees only, no vendor code
in Avante's MIT source, toolchains absent => `optIn` and build skipped.

## Ledger and vendor result

| Link | Repo | Commit | Licence | Result | Build |
| ---: | --- | --- | --- | --- | --- |
| 68 | `MirrorNetworking/Mirror` | `ff17fbdad17dd9229a9fb1e1ffd7ee58ce33e1f8` | MIT | Whole, `vendor/mirror` (3,086 files, 29,592,931 bytes) | optIn: Unity/.NET not installed; skipped |
| 69 | `FirstGearGames/FishNet` | `9de55ee581bffffa08ae91f378b9bc0b08d518d8` | Apache-2.0 | Whole, `vendor/fishnet` (1,812 files, 7,509,173 bytes) | optIn: Unity/.NET not installed; skipped |
| 70 | `abarichello/godot-ci` | `22a1d65c9eeb61b560cf3b1782a0c8d553d54333` | MIT | Whole, `vendor/godot-ci` (62 files, 216,776 bytes) | optIn: Godot/export templates/Butler not installed; skipped |

All three licences are permissive and allow commercial use and changes, so
all three are vendored whole with their original licence files,
`AVANTE-PROVENANCE.md`, and a per-file sha256 manifest in
`registry/vendor-repos.json`. FishNet keeps its `LICENSE.md`, `NOTICE` and
`THIRD PARTY NOTICE.md` (Apache-2.0 section 4(d) attribution and its MIT
third-party component notices). Each has one `optIn: true` entry in
`licenses.json` and in `THIRD_PARTY_NOTICES.md`. Their builds are skipped
because Unity/.NET and Godot/export templates/Butler are not installed here;
the manifest check verifies every file and licence hash.

## Wiring in the engine

### Netcode behind a flag or factory

`packages/avante-engine-sdk/src/netcode.js` is independent code (no vendor
file copied) with credited techniques from Mirror (MIT, link 68) and FishNet
(Apache-2.0, link 69):

- **Server-authoritative tick model** (`createTickClock`, `createServerAuthority`):
  fixed-step server clock with a catch-up cap and backlog drop; one pending
  input per client, sorted by client id, drained once per server tick; stale
  and duplicate sequence numbers are refused.
- **Message framing** (`encodeMessage`, `decodeMessage`, `createFrameDecoder`):
  `AV` magic, protocol version, type code, uint32 sequence and ack, payload
  length, FNV-1a checksum and UTF-8 JSON body. Bad magic, protocol, type,
  length, checksum or JSON is rejected. The stream decoder buffers partial
  chunks and returns complete frames only, with a payload byte cap.
- **Lag compensation** (`createLagCompensator`): bounded history of entity
  positions; `rewind(serverTick, latencyTicks)` clamps rewind to
  `maxRewindTicks` and interpolates between recorded ticks; `traceShot` finds
  the closest ray/sphere hit against the rewound world.
- **Interest/visibility management** (`createInterestManager`): per-observer
  radius filter, nearest-first ordering with id tie-break, and a hard
  `maxVisible` cap.
- **Snapshot interpolation** (`createSnapshotBuffer`, `interpolateSnapshots`):
  bounded tick-keyed snapshot history; `renderTick(serverTick)` holds
  `delayTicks` behind the server; `sample(renderTick)` clamps at the ends and
  linearly interpolates between bracketing snapshots.
- **Opt-in**: `AVANTE_NETCODE=1` (or `true`/`on`) or
  `createWorld(scene, { netcode: true, netcodeOptions })` creates a netcode
  session at `world.netcode`. With the flag off (default), `world.netcode` is
  `null`. The session never mutates the scene and `save()` returns exactly the
  same document; the default game and the Streamer Room never enable it.

### Godot CI script

`scripts/godot-ci-check.mjs` adapts godot-ci's headless export and
project/preset checklist independently (no workflow added, because the push
token has no workflow scope):

- `parseProjectGodot` / `parseExportPresets` read `project.godot` and
  `[preset.N]` blocks from `export_presets.cfg`.
- `checkGodotProject({ projectDir })` checks `config_version`, application
  name, `run/main_scene` exists under `res://`, at least one preset, unique
  preset names and known Godot platform names.
- `planHeadlessExport` / `exportArtifactName` build a safe artifact name and
  the `--headless --path . --export-release <preset> <output>` arguments.
- CLI: `node scripts/godot-ci-check.mjs <project-dir>` prints JSON and exits
  0 on success, 1 on faults, 2 on usage. Tested against the vendored
  `vendor/godot-ci/test-project` (5 presets) and a broken temp project.

No new GitHub workflow was added. If Andy wants a Godot export workflow, he
must decide it and land it through a token with workflow scope.

## Invariants and proofs

| Invariant | Proof |
| --- | --- |
| Whole vendor trees match their pinned sha256 manifests and licences | `node scripts/vendor-agents.mjs --check` passes 19/19 trees; chunk C test verifies every `vendor/mirror`, `vendor/fishnet`, `vendor/godot-ci` file, licence bytes/hash and provenance; `verifyRepo` returns `[]`. |
| Every manifest file is tracked in git despite upstream `.gitignore` | Chunk C test lists the git index for all three folders and asserts every manifest path is tracked with no `!!` ignored files. Mirror's `Packages/packages-lock.json` and `ProjectSettings/SceneTemplateSettings.json` were force-added with `git add -f`. |
| Default game and Streamer Room behaviour unchanged | Netcode test compares `createWorld(sceneDoc)` with `netcode: false` and env `AVANTE_NETCODE=1`; default `netcode` is `null`, `save()` is byte-identical with netcode on or off, and Streamer Room never sets the flag. Existing sandbox tests pass. |
| MIT files untouched by vendor code | All three ledger rows have `copied: []`; `checkAbsorb()` passes the no-copy guard (`findVendorCopyFaults`) over all 19 vendor trees and the full source tree. |
| Licence gate before copying | `registry/absorb-ledger.json` rows 68–70 and generated `docs/ABSORB-LEDGER.md` carry full commit, licence URL, sha256 and bytes; chunk C test checks local licence files against those pins offline. |
| Builds skipped, not faked | All three vendor registry entries are `optIn: true` with a `buildNote` naming the missing Unity/.NET or Godot/export-template/Butler toolchain; no build output is claimed. |

## Checks

Run on branch `roadmap/game-chunk-c` from `origin/master` (`63c9ce5b`):

- `node scripts/vendor-agents.mjs --check`: 19 repos whole, every file matches
  its pinned sha256 manifest.
- `npm run check:absorb`: pass; `check-absorb` reported 70 ledger rows, 16
  copied rows, 15 candidates, 7 plugin manifests, 19 whole vendor repos and
  87 vendored skills; ledger doc matched 70 rows; 42/42 tests passed.
- `node scripts/test-absorb-chunk-c.mjs`: 10/10 tests passed.
- `node scripts/test-parts.mjs absorb`: 85/85 tests passed.
- Related suites (`test-sandbox`, `test-notices`, `test-heartbeat`,
  `test-release`, `test-engine-sweep`, `test-absorb`, `test-absorb-chunk-a`,
  `test-absorb-chunk-b`, `test-absorb-agent-skills`,
  `test-absorb-youtube-research`): 94 tests, 93 passed, 1 skipped, 0 failed.
- `npm run typecheck`: exit 0.
- `node scripts/check-licences.mjs --media`: 64 entries, allowed list, pass.
- `node scripts/build-embedded.mjs --check`: embedded copy matches SDK source.
- `node scripts/absorb-ledger.mjs --check`: `docs/ABSORB-LEDGER.md` matches
  (70 rows).

No speed target and no speed claim. Build halving: not possible without
removing required upstream files or required netcode features.
