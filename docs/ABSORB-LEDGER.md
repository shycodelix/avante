# The absorb ledger

One row per repository looked at, in the order it was gated. Read this before a
pass, and add the row **before** any code is copied: a repo with no row here has
not been gated and its code may not be vendored.

Status grammar, one row per repo:

| mark | meaning |
|---|---|
| `code` | permissive licence (MIT, Apache-2.0, BSD, MPL, zlib, Unlicense, public domain): code may be vendored whole, in its own folder, with its notice and this row |
| `reference` | GPL/AGPL, a licence that bans commercial use, no licence, or an unclear one: notes and links only, **no copied code** |
| `link-only` | weights, models or media that are not downloaded at all; the URL is the record |
| `ungated` | listed in a pass but not yet read; nothing may be taken from it until this changes |

## How each row was read

`GET https://api.github.com/repos/<owner>/<repo>/license` — the GitHub licence API
returns the licence file's `sha`, its `spdx_id` and its text. Two things follow,
and both are limits worth stating:

- The **sha is the blob sha of the licence file**, not the repository's commit
  sha. A blob sha addresses content exactly, so it pins the text that was read;
  it does not pin the tree. Where a pass needs the tree pinned, the row says
  `commit: not captured`.
- `spdx_id: NOASSERTION` means GitHub could not classify the text. The text was
  then read by eye and classified here, with the reading written down.

## Pass 1 — game, 3D and audio (19 repos)

Read 2026-12-15. Ten gated, nine still ungated; nothing copied.

| id | repo | licence (spdx) | licence blob sha | verdict | what we would take |
|---|---|---|---|---|---|
| R-056 | [nem0/LumixEngine](https://github.com/nem0/LumixEngine) | MIT | `9ba434f2c8e6562fd18c60a2d0598bdb26eb2b96` | `code` | editor/engine techniques for the 3D side |
| R-057 | [armory3d/armory](https://github.com/armory3d/armory) | NOASSERTION — text is *The zlib/libpng License* | `55eeab0529a4fa7c3a3806ab0f36e9cfbf0bb0ca` | `code` | zlib-style permissive: engine/Blender-integration techniques |
| R-058 | [PanosK92/SpartanEngine](https://github.com/PanosK92/SpartanEngine) | NOASSERTION — custom *Spartan Engine License 2.0* | `95788bb874a68fc2bc826720992397f1c125db53` | `reference` | **no code**: free for non-commercial use, but commercial use needs a written agreement and a royalty above $1M. That is not an open-source licence and it bans the commercial case |
| R-059 | [IvanMurzak/Unity-MCP](https://github.com/IvanMurzak/Unity-MCP) | Apache-2.0 | `106983b4c6f49a91c4dd7b11dc19a4927c42ccda` | `code` | the *shape* of editor-control tools: command list, safe limits, one confirm for a file change |
| R-060 | [flopperam/unreal-engine-mcp](https://github.com/flopperam/unreal-engine-mcp) | none found (API 404) | — | `reference` | **no code**: no licence file, so nothing may be copied |
| R-061 | [keijiro/AICommand](https://github.com/keijiro/AICommand) | Unlicense (public domain) | `fdddb29aa445bf3d6a5d843d6dd77e10a9f99657` | `code` | command-palette shape for editor actions |
| R-062 | [azagaya/laigter](https://github.com/azagaya/laigter) | GPL-3.0 | `c3f5b52d35d2ad072bf18419ac706ca689eb7b91` | `reference` | **no code**: GPL-3.0 would force the engine's MIT files under GPL. Map-generation maths is read and re-derived, never copied |
| R-063 | [Zylann/godot_voxel](https://github.com/Zylann/godot_voxel) | MIT | `c6df5f9b42179cfc6245605f893de66e1c04c530` | `code` | voxel storage and streaming techniques |
| R-064 | [marian42/wavefunctioncollapse](https://github.com/marian42/wavefunctioncollapse) | MIT | `f253aa07eb1ba24f1a7846ebd15c68dc84468877` | `code` | the WFC solver and its adjacency rules |
| R-065 | [suno-ai/bark](https://github.com/suno-ai/bark) | MIT | `11aac3a9d4e5b3e8f6c8251b275895142190a40e` | `code` + `link-only` | the code may be vendored; **the weights are a link only** and are never downloaded |
| R-066 | [princeton-vl/infinigen](https://github.com/princeton-vl/infinigen) | BSD-3-Clause | `79cea8765d29456ddfeeba9da6828aeceaf11e2b` | `code` | procedural world rules |
| R-067 | [FirstGearGames/FishNet](https://github.com/FirstGearGames/FishNet) | Apache-2.0 | `d645695673349e3947e8e5ae42332d0ac3164cd7` | `code` | ideas only for game netcode |
| R-068 | [MirrorNetworking/Mirror](https://github.com/MirrorNetworking/Mirror) | MIT | `63a97b20bca3a0dabd37fbd294d6f553155cc2b4` | `code` | ideas only for game netcode |
| R-069 | [abarichello/godot-ci](https://github.com/abarichello/godot-ci) | MIT | `51ff12dcb10fb69c2438cf7598a1a2c0794e111a` | `code` | CI workflow shape for a Godot build |

Two more are `reference` on the same reading:

| id | repo | licence (spdx) | licence blob sha | verdict | reason |
|---|---|---|---|---|---|
| R-070 | [BespokeSynth/BespokeSynth](https://github.com/BespokeSynth/BespokeSynth) | GPL-3.0 | `9cecc1d4669ee8af2ca727a5d8cde10cd8b2d7cc` | `reference` | GPL-3.0 is copyleft; the modular-synth graph is read, then re-derived |
| R-071 | [helio-fm/helio-sequencer](https://github.com/helio-fm/helio-sequencer) | GPL-3.0 | `94a045322262546cfb9d72561e1d587b5c2ffb1e` | `reference` | GPL-3.0; tracker timing is read, then re-derived |

Seventeen of nineteen gated. Still ungated and therefore untouchable:
`Roblox/cube`, `nv-tlabs/LLaMA-Mesh`, `riffusion/riffusion-hobby` — all three are
weights-first, so their weights are `link-only` under any reading, and their code
still needs a gate before use.

## Vendoring

`registry/absorb-vendor.json` lists the `code` rows and `scripts/absorb-vendor.mjs`
clones each one whole into `vendor/<slug>/`, with its licence and a
`PROVENANCE.md` naming the commit. It refuses any row whose verdict is not `code`,
so a mistyped plan cannot smuggle GPL into the tree. It runs where a shell exists
— `.github/workflows/absorb-vendor.yml`, on a `freebuff-absorb-*` branch or by
hand — because the chat has no clone.

Ungated in this pass, so nothing may be taken from them yet: `Roblox/cube`,
`nv-tlabs/LLaMA-Mesh`, `princeton-vl/infinigen`,
`BespokeSynth/BespokeSynth`, `helio-fm/helio-sequencer`,
`riffusion/riffusion-hobby`, `MirrorNetworking/Mirror`,
`FirstGearGames/FishNet`, `abarichello/godot-ci`.

## Pass 2 — marketing and business development (21 repos)

Not started. No row, no code. The brief names most licences (twenty is AGPL-3.0
and therefore `reference`; the rest MIT or Apache-2.0), and each still has to be
read at its own commit before use, exactly as above.

## Pass 3 — web design and creative tools (18 sites)

Not started. Most are sites rather than repositories, so the gate is "is there a
free/open-source part at all", and a site that is closed is `reference` with the
reason written down.

## Rules this ledger enforces

1. A row exists before code is copied.
2. `reference` means notes and links; the licence text is the reason and is not
   a formality.
3. Weights and models are `link-only`, always.
4. An `ungated` repo is not a maybe; it is nothing.
