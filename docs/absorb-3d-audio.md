# Absorb: the 19 game, 3D and audio repos (R-125, R-127, R-128, R-136)

Queued by Andy on 2026-12-15 19:29 as the last part of the roadmap. The 19
repos are links 52–70 of `registry/absorb-ledger.json`.

## No repo was absorbed twice

Chunks A, B and C already landed the 19 repos:

- **R-125, chunk A** (links 52–63): `docs/absorb-game-chunk-a.md`.
- **R-127, chunk B** (links 64–67): `docs/roadmap.md` R-127.
- **R-128, chunk C** (links 68–70): `docs/absorb-game-chunk-c.md`.

R-136 is an audit and correction pass. It copies no repo again. It checks every
row against the tree and fixes one licence-gate fault: `helio-sequencer`
(GPL-3.0) had been vendored whole. GPL-3.0 is reference only under this pass's
rule, so `vendor/helio-sequencer` was removed and the row, licence record,
audio lookup and test were corrected. There is now no double absorb and no GPL
code in the vendored parts.

## Licence gate and result for all 19

Permissive code is kept whole under `vendor/<name>/` with its original licence,
`AVANTE-PROVENANCE.md` and a pinned sha256 manifest. Reference-only rows have
no vendor folder, no copy and no `licenses.json` entry.

| # | Repo | Commit | Licence | Gate result | Where |
| ---: | --- | --- | --- | --- | --- |
| 1 | `nem0/LumixEngine` | `b4490031ca9b5e39463a2d86599fec187c60eaff` | MIT | Whole, optIn | `vendor/lumix-engine` |
| 2 | `armory3d/armory` | `b10de73907a785c2be8b8a2d41bad5abe4b8666e` | Zlib | Whole, optIn | `vendor/armory` |
| 3 | `PanosK92/SpartanEngine` | `dbf75df8a0e3664fa7a604fb4fc41b20b640561f` | Spartan Engine License 2.0 (commercial terms) | Reference only | no vendor |
| 4 | `IvanMurzak/Unity-MCP` | `24b9bbd810c822295f64349f0c29024b8bb4edf5` | Apache-2.0 | Whole, optIn | `vendor/unity-mcp` |
| 5 | `flopperam/unreal-engine-mcp` | `b1b495b7c396002108ecf5fed7853e5799be834c` | none at pinned commit | Reference only | no vendor |
| 6 | `keijiro/AICommand` | `047400f5c5714fc7907e423202bbde645ee8ef40` | Unlicense | Whole, optIn | `vendor/aicommand` |
| 7 | `azagaya/laigter` | `017467047d0ebcb95f957a44560d88e00bedbc4e` | GPL-3.0 | Reference only | no vendor |
| 8 | `Roblox/cube` | `3c6d06ddbef3160a1e1950cb13ab63dd12a61e50` | CUBE3D RESEARCH-ONLY RAIL-MS | Left out; bans commercial use and changes; weights link only | no vendor |
| 9 | `nv-tlabs/LLaMA-Mesh` | `82a36bc0bb0bf72259c28747e7e80a4e15122bc7` | NVIDIA non-commercial + Llama 3.1 | Left out; weights link only | no vendor |
| 10 | `princeton-vl/infinigen` | `3a33ea7191a9cece395eb572ee6136643b3c2a80` | BSD-3-Clause | Whole, optIn | `vendor/infinigen` |
| 11 | `Zylann/godot_voxel` | `5c13111d4589f0a2b0ea7fb07837776ab714230b` | MIT | Whole, optIn | `vendor/godot-voxel` |
| 12 | `marian42/wavefunctioncollapse` | `8750c537e6c8f95806ba709e2ae5d940fd51bff3` | MIT | Whole, optIn | `vendor/wavefunctioncollapse` |
| 13 | `suno-ai/bark` | `f4f32d4cd480dfec1c245d258174bc9bde3c2148` | MIT | Whole, optIn; prompts only, no weights | `vendor/bark` |
| 14 | `BespokeSynth/BespokeSynth` | `a2bf4b611381f7c94d5dc37dbdde6d96e30e517d` | GPL-3.0 | Reference/link only; unclear Franklin Gothic font rights, whole tree out | no vendor |
| 15 | `helio-fm/helio-sequencer` | `a458d9505bf4b020ded6c21407183bb2fee43fcd` | GPL-3.0 | Reference only; corrected in R-136, no code or data copied | no vendor |
| 16 | `riffusion/riffusion-hobby` | `94c29abbdc1de60b3e03131715ea8c3da12bd933` | MIT | Whole, optIn; seeds/masks only, no weights | `vendor/riffusion-hobby` |
| 17 | `MirrorNetworking/Mirror` | `ff17fbdad17dd9229a9fb1e1ffd7ee58ce33e1f8` | MIT | Whole, optIn | `vendor/mirror` |
| 18 | `FirstGearGames/FishNet` | `9de55ee581bffffa08ae91f378b9bc0b08d518d8` | Apache-2.0 | Whole, optIn | `vendor/fishnet` |
| 19 | `abarichello/godot-ci` | `22a1d65c9eeb61b560cf3b1782a0c8d553d54333` | MIT | Whole, optIn | `vendor/godot-ci` |

Count: **12 whole vendor parts**, **7 reference-only/left-out rows**. No model
weights were downloaded. Every row keeps its URL, full commit and licence pin
in `registry/absorb-ledger.json` and the generated `docs/ABSORB-LEDGER.md`.

## What the engine took

- **Engine and editor**: `world-absorb.js` has an independent sparse 16³ voxel
  store, greedy blocky mesher, WFC solver and deterministic procedural world
  graph behind `AVANTE_WORLD_GRAPH=1`; the default world and Streamer Room save
  stay unchanged. `editor-tools.js` has 11 typed editor tools with safe limits,
  the authority ladder and exactly one confirm for every file change (replay
  refused). `asset-maps.js` has independent normal, parallax and occlusion
  maths. These use the ideas from LumixEngine, Armory, infinigen, godot_voxel,
  wavefunctioncollapse, Unity-MCP, AICommand and laigter; no vendor code was
  copied into MIT files.
- **Audio**: `npm run audio` reads the Bark speaker prompt catalogue and the
  Riffusion seed/mask dimensions offline, checking each file's sha256 against
  the pin. Helio is now a reference-only link for tracker timing and
  equal-division ideas. Bark style voice and the music synth/generation lanes
  remain links and local-lane notes only; no weights or inference are bundled.
- **Networking and CI**: `netcode.js` has server-authoritative ticks, input
  sequencing, framing, lag compensation, interest management and snapshot
  interpolation behind `AVANTE_NETCODE` / `createWorld(scene, { netcode: true })`.
  `scripts/godot-ci-check.mjs` checks a Godot project and plans a headless
  export. No new workflow was added.
- **Builds**: all 12 whole trees are `optIn: true`; their native builds were
  not run because premake/Vulkan, Haxe/Kha/Blender, Unity/.NET, Godot/SCons,
  JUCE or export templates are absent here. Builds were skipped, not faked.
  `node scripts/vendor-agents.mjs --check` proves all 42 pinned vendor trees
  (including these 12) match their sha256 manifests.

## Bug fixed in R-136 with a property test

The licence gate let `helio-sequencer` (GPL-3.0) be copied whole because the
general vendor validator allowed an opt-in GPL part. The pass rule says GPL or
AGPL is reference only. The fix removes the vendor tree, its
`registry/vendor-repos.json` entry, its `licenses.json` entry and its audio
lookup, and leaves the ledger row as reference only.

`scripts/test-absorb-3d-audio.mjs` has a fail-before/pass-after property over
all 19 rows: any row with GPL, AGPL, non-commercial, research-only, no-licence
or custom restricted terms must have no vendor folder, no vendor registry entry
and no `licenses.json` entry. Before this fix the helio row failed that check;
now every restricted row passes. It also proves the 19 rows appear once each
with full commits, all 12 permissive rows have a vendor folder and all 7
restricted rows do not.

## Invariants touched

| Invariant | Proof |
| --- | --- |
| A repo is absorbed once and only once | `test-absorb-3d-audio.mjs` checks one ledger row per repo, links 52–70, and the exact 12/7 split. |
| GPL/AGPL, no licence, unclear or non-commercial terms never copy code | The 19-row restricted property test plus removal of `vendor/helio-sequencer`; `check-absorb` passes with no copy fault. |
| Whole vendor trees stay whole and untouched | `vendor-agents.mjs --check` passes for 42 repos; original licence and provenance remain; no file under `vendor/` was edited. |
| No vendor code enters Avante's MIT files | `check-absorb` no-copy guard passes; the reference-only rows have no vendor tree and empty `copied`. |
| No model weights are downloaded | No weight extensions (`*.bin`, `*.pt`, `*.pth`, `*.ckpt`, `*.safetensors`, `*.gguf`) exist under the audio vendor folders; Bark/Riffusion prompts and seeds are small upstream files. |
| Rules, preset and outside repos stay untouched | No model preset change; nothing pushed to the retired clipfarm repo; no `shycodelix-site` file. |

## Checks run

- `node scripts/vendor-agents.mjs --check` — 42 repos whole.
- `npm run check:absorb` / `node scripts/check-absorb.mjs` — 109 ledger rows,
  42 whole vendor repos, all checks pass.
- `node scripts/absorb-ledger.mjs --check` and `node scripts/notices.mjs --check`.
- `node --test --test-reporter=spec scripts/test-absorb-3d-audio.mjs scripts/test-absorb-chunk-a.mjs scripts/test-absorb-chunk-b.mjs scripts/test-absorb-chunk-c.mjs`.
- `node scripts/check-licences.mjs --media`, `node scripts/check-avante.mjs`,
  `node scripts/build-embedded.mjs --check`, `npm run typecheck`,
  `node scripts/check-tracker.mjs`.

No speed target and no before/after speed claim. The R-136 diff removes the
vendored helio tree and adds the audit doc and test; it cannot be halved
without dropping the licence correction, proof or required audit records.
Patch set: `patches/absorb-3d-audio/0001/`.
