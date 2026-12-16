# Queued absorb: 19 game, 3D and audio repos (chunk A of 3)

Date: 2026-12-16. Chunk A is links 52–63 of `registry/absorb-ledger.json`
(63 rows total after this pass: earlier 51 links plus 12 chunk A links).
Chunks B (audio) and C (networking and Godot CI) are next and are not in this
pass.

## Chunk A — 12 game-engine and 3D-world repos

| Link | Repo | Pinned commit | Licence at commit | Gate result |
| ---: | --- | --- | --- | --- |
| 52 | https://github.com/nem0/LumixEngine | `b4490031ca9b5e39463a2d86599fec187c60eaff` | MIT | Whole in `vendor/lumix-engine/`, optIn |
| 53 | https://github.com/armory3d/armory | `b10de73907a785c2be8b8a2d41bad5abe4b8666e` | Zlib | Whole in `vendor/armory/`, optIn |
| 54 | https://github.com/PanosK92/SpartanEngine | `dbf75df8a0e3664fa7a604fb4fc41b20b640561f` | custom Spartan Engine License 2.0 (commercial terms) | Reference only, no vendor |
| 55 | https://github.com/IvanMurzak/Unity-MCP | `24b9bbd810c822295f64349f0c29024b8bb4edf5` | Apache-2.0 | Whole in `vendor/unity-mcp/`, optIn |
| 56 | https://github.com/flopperam/unreal-engine-mcp | `b1b495b7c396002108ecf5fed7853e5799be834c` | none at pinned commit (NOASSERTION) | Reference only, no vendor |
| 57 | https://github.com/keijiro/AICommand | `047400f5c5714fc7907e423202bbde645ee8ef40` | Unlicense | Whole in `vendor/aicommand/`, optIn |
| 58 | https://github.com/azagaya/laigter | `017467047d0ebcb95f957a44560d88e00bedbc4e` | GPL-3.0 | Reference only, no vendor |
| 59 | https://github.com/Roblox/cube | `3c6d06ddbef3160a1e1950cb13ab63dd12a61e50` | CUBE3D RESEARCH-ONLY RAIL-MS (no commercial use or changes) | Left out, no vendor |
| 60 | https://github.com/nv-tlabs/LLaMA-Mesh | `82a36bc0bb0bf72259c28747e7e80a4e15122bc7` | NVIDIA non-commercial + Llama 3.1 | Left out, no vendor, no weights |
| 61 | https://github.com/princeton-vl/infinigen | `3a33ea7191a9cece395eb572ee6136643b3c2a80` | BSD-3-Clause | Whole in `vendor/infinigen/`, optIn |
| 62 | https://github.com/Zylann/godot_voxel | `5c13111d4589f0a2b0ea7fb07837776ab714230b` | MIT | Whole in `vendor/godot-voxel/`, optIn |
| 63 | https://github.com/marian42/wavefunctioncollapse | `8750c537e6c8f95806ba709e2ae5d940fd51bff3` | MIT | Whole in `vendor/wavefunctioncollapse/`, optIn |

## Rules applied

- Licence gate first: each licence was read at the pinned commit, stored under
  `licenseUrl` + `commit` + `licenseSha256` + `licenseBytes` in the ledger and
  rendered with its URL and full commit in `docs/ABSORB-LEDGER.md`.
- Whole vendor rule: the seven permissive repos stay whole in their own
  `vendor/<name>/` folder with the original licence file, `AVANTE-PROVENANCE.md`
  and a sha256 manifest in `registry/vendor-repos.json`. No vendor code went
  into Avante MIT files. Restricted licences are notes/links only.
- Build rule: the seven whole repos all need toolchains not present on this
  machine (premake5/Vulkan, Haxe/Kha/Blender, Unity, Unity, Blender,
  Godot/SCons, Unity/.NET). They are `optIn: true` with a `buildNote` and their
  builds are skipped, not claimed as passing. The manifest check verifies every
  file and licence hash.
- No model weights downloaded; LLaMA-Mesh and Cube are links only.
- Wiring: `packages/avante-engine-sdk/src/world-absorb.js` holds independent
  voxel storage/meshing, WFC and world-graph code behind `AVANTE_WORLD_GRAPH=1`
  or `createWorld(scene, { worldGraph: true })`; default stays off so Streamer
  Room is unchanged. `editor-tools.js` gives Ava editor commands, safe limits
  and the one-confirm rule through the authority ladder. `asset-maps.js` holds
  independent normal/parallax/occlusion map maths.

Chunks B and C stay queued after this pass. Details, checks and invariants are
in `docs/absorb-game-chunk-a.md`.

Status after R-128: all three chunks are delivered (chunk A R-125, chunk B R-127, chunk C R-128). Chunk C closes the 19-repo game/3D/audio absorb list.
