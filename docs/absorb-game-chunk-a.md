# Absorb: game and 3D-world repos, chunk A (R-125)

Chunk A of the 19 game, 3D and audio repositories (links 52–63 of
`registry/absorb-ledger.json`). Licence first, whole vendor trees only, no
vendor code in Avante's MIT source, toolchains absent => `optIn` and build
skipped. Chunks B (audio) and C (networking and Godot CI) follow.

## Ledger and vendor result

| Link | Repo | Commit | Licence | Result | Build |
| ---: | --- | --- | --- | --- | --- |
| 52 | `nem0/LumixEngine` | `b4490031ca9b5e39463a2d86599fec187c60eaff` | MIT | Whole, `vendor/lumix-engine` (1347 files) | optIn: premake5/Vulkan not installed; skipped |
| 53 | `armory3d/armory` | `b10de73907a785c2be8b8a2d41bad5abe4b8666e` | Zlib | Whole, `vendor/armory` (750 files) | optIn: Haxe/Kha/Blender not installed; skipped |
| 54 | `PanosK92/SpartanEngine` | `dbf75df8a0e3664fa7a604fb4fc41b20b640561f` | custom Spartan Engine License 2.0 | Reference only; commercial threshold/royalty terms | None |
| 55 | `IvanMurzak/Unity-MCP` | `24b9bbd810c822295f64349f0c29024b8bb4edf5` | Apache-2.0 | Whole, `vendor/unity-mcp` (4997 files) | optIn: Unity/.NET not installed; skipped |
| 56 | `flopperam/unreal-engine-mcp` | `b1b495b7c396002108ecf5fed7853e5799be834c` | none at pinned commit (NOASSERTION) | Reference only | None |
| 57 | `keijiro/AICommand` | `047400f5c5714fc7907e423202bbde645ee8ef40` | Unlicense | Whole, `vendor/aicommand` (40 files) | optIn: Unity not installed; skipped |
| 58 | `azagaya/laigter` | `017467047d0ebcb95f957a44560d88e00bedbc4e` | GPL-3.0 | Reference only; notes/links, no copied code | None |
| 59 | `Roblox/cube` | `3c6d06ddbef3160a1e1950cb13ab63dd12a61e50` | CUBE3D RESEARCH-ONLY RAIL-MS | Left out; bans commercial use and changes | None |
| 60 | `nv-tlabs/LLaMA-Mesh` | `82a36bc0bb0bf72259c28747e7e80a4e15122bc7` | NVIDIA non-commercial + Llama 3.1 | Left out; weights are links only | None |
| 61 | `princeton-vl/infinigen` | `3a33ea7191a9cece395eb572ee6136643b3c2a80` | BSD-3-Clause | Whole, `vendor/infinigen` (2069 files) | optIn: Blender not installed; skipped |
| 62 | `Zylann/godot_voxel` | `5c13111d4589f0a2b0ea7fb07837776ab714230b` | MIT | Whole, `vendor/godot-voxel` (1370 files) | optIn: Godot/SCons not installed; skipped |
| 63 | `marian42/wavefunctioncollapse` | `8750c537e6c8f95806ba709e2ae5d940fd51bff3` | MIT | Whole, `vendor/wavefunctioncollapse` (150 files) | optIn: Unity/.NET not installed; skipped |

Each whole repo keeps its original licence file, `AVANTE-PROVENANCE.md` and a
per-file sha256 manifest in `registry/vendor-repos.json`. `licenses.json` has
one `optIn: true` entry per whole repo, and `Zlib` was added to both the
licence allow-list and `PERMISSIVE_ABSORB_LICENCES`. Restricted repos have no
vendor folder, no `licenses.json` entry and no copied files. No model weights
were downloaded. Builds were skipped for the seven whole repos because their
toolchains are not installed here; the manifest check passes for all seven.

## Wiring in the engine

### World graph behind a flag

`packages/avante-engine-sdk/src/world-absorb.js` is independent code (no
vendor file copied) with credited techniques:

- **Voxel storage and meshing** (idea from `godot-voxel`, MIT): `createVoxelStore`
  stores 16×16×16 `Uint8Array` chunks sparsely, supports negative coordinates,
  removes empty chunks and caps chunks (`maxVoxelChunks = 256`). `blockyMesh`
  does greedy quad merging of exposed block faces and returns triangles.
- **WFC solver** (idea from `wavefunctioncollapse`, MIT): `solveWfc` uses
  bitmask domains, arc-consistency propagation, minimum-entropy cell choice,
  weighted seeded selection and bounded backtracking. `wfcRulesFromGrid`
  derives symmetric neighbour rules from a sample. Limits: side ≤ 64, ≤ 30
  tiles, bounded backtracks/steps.
- **Procedural world graph** (idea from `infinigen`, BSD-3-Clause, plus
  renderer/mesh boundaries from LumixEngine MIT and Armory Zlib):
  `buildWorldGraph` builds deterministic sector, prop and landmark nodes and
  `contains`/`neighbor` edges over `procgen.sectorPlan`; `validateWorldGraph`
  checks every edge resolves and every owner matches its `contains` edge.
  `voxelPreviewForPlan` turns a sector plan into a small voxel preview.
- **Flag**: `AVANTE_WORLD_GRAPH=1` (or `true`/`on`) or
  `createWorld(scene, { worldGraph: true })` builds the graph and exposes
  `world.worldGraph` and `world.buildWorldGraph(options)`. With the flag off
  (default, or explicit `false`), `world.worldGraph` is `null` and `save()`
  returns exactly the same scene. The graph never mutates the scene, so
  Streamer Room's existing flow is unchanged.

### Ava editor-control tools

`packages/avante-engine-sdk/src/editor-tools.js` takes the tool-shape lessons
from `unity-mcp` (Apache-2.0) and `aicommand` (Unlicense): per-domain tools
(`editor.list/inspect/select/createObject/moveObject/deleteObject/writeFile/
saveScene/play/pause/stop`), typed params, per-call safe limits and a small
runtime adapter. `unreal-engine-mcp` was notes only because it has no licence.

- Read-only tools classify on the authority ladder (`registry/authority.json`)
  and need no confirmation.
- Every file-changing tool calls `classify()` and then requires exactly one
  explicit confirmation (`confirmations: 1`), even when the ladder says
  `alone`; a ladder `ask` (for example deleting an object it does not own)
  still produces only one prompt, not two. Applying without confirmation
  changes nothing. Applying the same plan twice is refused.
- Safe limits: 256 objects, name pattern (`^[a-z][a-z0-9-]{0,63}$`), path
  confined to `assets/`, `scripts/` or `scenes/` with no `..`, hidden segments,
  backslashes or spaces, allowed extensions, content ≤ 32,768 bytes,
  coordinates ≤ 1,000,000, unknown tools/args refused.
- No Unity or Unreal process runs here; the adapter is an in-memory session.

### Asset map maths

`packages/avante-engine-sdk/src/asset-maps.js` implements independent standard
height-map maths for asset tools: luminance/alpha heightfield from a sprite,
RGB8 normal map from height gradients, 8-bit parallax height map with an
offset helper, and 8-bit occlusion approximation from local height
differences, with side/pixel/radius limits.

`laigter` (GPL-3.0) was reference only: no vendor folder, no code, shaders or
assets copied. The map maths is standard independent code; notes and the
source link are in the ledger row 58. `cube` (research-only, no commercial use
or changes) and `LLaMA-Mesh` (NVIDIA non-commercial + Llama terms) are links
only; no weights downloaded. `SpartanEngine` stays out because its custom
licence has commercial threshold/royalty terms.

## Checks and invariants

`node --test scripts/test-absorb-chunk-a.mjs` proves:

1. Ledger has 63 rows; links 52–63 carry URL, full commit, pinned licence
   hash/bytes and `copied: []`; generated `docs/ABSORB-LEDGER.md` shows URLs
   and full commits; `Zlib` is allowed.
2. Seven whole vendor repos are `optIn` with notes; restricted repos have no
   vendor folder or licence entry; all vendor manifests verify; copy guard
   finds no vendor file copied outside `vendor/`.
3. World graph default is off and `save()` is identical with flag off/on;
   graph validation rejects broken edges/owners; limits reject bad radius,
   center, lod.
4. Voxel storage roundtrip/prune/cap properties; blocky mesh emits six quads
   for one cube and merges a 2×1×1 cuboid into six quads; WFC sample
   round-trip, deterministic seed, contradiction and limits.
5. Every editor tool validates; file-changing tools need exactly one confirm;
   unconfirmed calls leave session untouched; replay refused; object cap
   enforced; property loop over bad paths and argument limits.
6. Asset maps: flat normal/occlusion, spike normals unit length, parallax
   offset increases with height, occlusion darkens next to a spike, grid
   limits and errors.

Other checks run for this pass: `node scripts/check-absorb.mjs`,
`node scripts/absorb-ledger.mjs --check`, `node scripts/check-licences.mjs
--media`, `node scripts/notices.mjs --check`, `node scripts/vendor-agents.mjs
--check`, `node scripts/build-embedded.mjs`, `node scripts/build-embedded.mjs
--check`, `node --test scripts/test-absorb.mjs scripts/test-ai-cli.mjs
scripts/test-embedded.mjs scripts/test-sandbox.mjs
scripts/test-sandbox-assets.mjs`, typecheck and focused Rust tests. No speed
target and no before/after speed claim.

## Decisions for Andy

- **laigter (GPL-3.0)**: kept as reference/notes only, no vendor tree and no
  copied map code. If you want laigter itself inside Avante, it would need an
  opt-in whole vendor part under GPL terms with its own process; the clean
  independent `asset-maps.js` avoids that. Decide whether to keep the clean
  room module or add an opt-in GPL external tool later.
- **Restricted repos**: `SpartanEngine` (custom commercial licence),
  `unreal-engine-mcp` (no licence at pinned commit), `cube` (research-only, no
  commercial use/changes) and `LLaMA-Mesh` (NVIDIA non-commercial + Llama
  terms) remain notes/links only. If upstream adds a permissive licence or
  changes terms, revisit with a new pinned commit.
- **Toolchain builds**: all seven whole vendor repos are stored and verified
  by manifest but built skipped (`optIn`) because Unity, Unreal, Blender,
  Haxe/Kha, Godot/SCons and premake/Vulkan are not installed here. Builds
  remain a follow-up on a machine with each toolchain; no pass was faked.
