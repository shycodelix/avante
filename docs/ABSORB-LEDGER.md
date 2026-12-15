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

Read 2026-12-15. The first fourteen gated; nothing copied.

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

Two more are `reference` on the same reading, found when the gate was widened:

| id | repo | licence (spdx) | licence blob sha | verdict | reason |
|---|---|---|---|---|---|
| R-070 | [BespokeSynth/BespokeSynth](https://github.com/BespokeSynth/BespokeSynth) | GPL-3.0 | `9cecc1d4669ee8af2ca727a5d8cde10cd8b2d7cc` | `reference` | GPL-3.0 is copyleft; the modular-synth graph is read, then re-derived |
| R-071 | [helio-fm/helio-sequencer](https://github.com/helio-fm/helio-sequencer) | GPL-3.0 | `94a045322262546cfb9d72561e1d587b5c2ffb1e` | `reference` | GPL-3.0; tracker timing is read, then re-derived |

The last three were held back as "weights-first" and are now read. Two of them turn
out to be worse than weights-first: their *code* licence forbids the commercial
case outright.

| id | repo | licence (spdx) | licence blob sha | verdict | reason |
|---|---|---|---|---|---|
| R-072 | [Roblox/cube](https://github.com/Roblox/cube) | NOASSERTION — *CUBE3D Research-Only RAIL-MS License* | `b6766c6e5429443c1bd17db71201d1a94a993327` | `reference` | the licence names "Cube3d-v0.1 and related inference code" as the licensed artifacts, and *Permitted Purpose* is "academic or research purposes only". Its Use Restrictions also forbid reverse-engineering the training data. No code |
| R-073 | [nv-tlabs/LLaMA-Mesh](https://github.com/nv-tlabs/LLaMA-Mesh) | NOASSERTION — *NVIDIA License* | `68e9a6327523f6b1a20c8c3a410e46dab4e52dd3` | `reference` | §3.3 Use Limitation: the work and its derivatives "only may be used or intended for use non-commercially", where non-commercial means research or evaluation only. It also carries the Llama 3.1 Community Licence. No code |
| R-074 | [riffusion/riffusion-hobby](https://github.com/riffusion/riffusion-hobby) | MIT | `0bb776bbb911084088dea36fe64a438233b1ec4e` | `code` + `link-only` | plain MIT, © 2022 Hayk Martiros and Seth Forsgren. The **weights** live on Hugging Face (`riffusion/riffusion-model-v1`) and are a link only — never downloaded |

**Nineteen of nineteen gated: twelve `code`, seven `reference`.** Nothing in this
pass is ungated any more, nothing has been copied into an Avante source file, and
the only code that moves is the vendoring run writing `vendor/<slug>/`.

## Vendoring

`registry/absorb-vendor.json` lists the `code` rows and `scripts/absorb-vendor.mjs`
clones each one whole into `vendor/<slug>/`, with its licence and a
`PROVENANCE.md` naming the commit. It refuses any row whose verdict is not `code`,
so a mistyped plan cannot smuggle GPL into the tree. It runs where a shell exists
— `.github/workflows/absorb-vendor.yml`, on a `freebuff-absorb-*` branch or by
hand — because the chat has no clone.

The three rows R-072…R-074 closed the pass: nothing in it is ungated, so the only
question left is which `code` rows are worth the disk. Every one listed in the plan
is cloned whole; a `reference` row is never cloned, and the script refuses it even
if the plan were wrong.

### Where the vendored trees live

Decided 2026-12-16: **`vendor/` moves to `master` only after a technique from it
has been rewritten in Avante's own code.** Until then the twelve trees stay on
`freebuff-absorb-1`; `master` carries none of them. Nothing inside `vendor/`
changes under this rule — it is still the upstream tree, untouched — and the
rewrite lands in Avante's own source, linked to the row that accepted it.

### What the run actually put in the tree

Twelve trees, one commit each, written by `.github/workflows/absorb-vendor.yml` on
`freebuff-absorb-1`. The sha is the upstream commit that was cloned; each folder's
`PROVENANCE.md` carries the same line, and its own `LICENSE` sits beside it.

| id | folder | commit | licence |
|---|---|---|---|
| R-056 | `vendor/lumix/` | `b4490031ca9b5e39463a2d86599fec187c60eaff` | MIT |
| R-057 | `vendor/armory/` | `b10de73907a785c2be8b8a2d41bad5abe4b8666e` | zlib |
| R-059 | `vendor/unity-mcp/` | `24b9bbd810c822295f64349f0c29024b8bb4edf5` | Apache-2.0 |
| R-061 | `vendor/aicommand/` | `047400f5c5714fc7907e423202bbde645ee8ef40` | Unlicense |
| R-063 | `vendor/godot-voxel/` | `5c13111d4589f0a2b0ea7fb07837776ab714230b` | MIT |
| R-064 | `vendor/wavefunctioncollapse/` | `8750c537e6c8f95806ba709e2ae5d940fd51bff3` | MIT |
| R-065 | `vendor/bark/` | `f4f32d4cd480dfec1c245d258174bc9bde3c2148` | MIT, weights not fetched |
| R-066 | `vendor/infinigen/` | `3a33ea7191a9cece395eb572ee6136643b3c2a80` | BSD-3-Clause |
| R-067 | `vendor/fishnet/` | `9de55ee581bffffa08ae91f378b9bc0b08d518d8` | Apache-2.0 |
| R-068 | `vendor/mirror/` | `ff17fbdad17dd9229a9fb1e1ffd7ee58ce33e1f8` | MIT |
| R-069 | `vendor/godot-ci/` | `22a1d65c9eeb61b560cf3b1782a0c8d553d54333` | MIT |
| R-074 | `vendor/riffusion/` | `94c29abbdc1de60b3e03131715ea8c3da12bd933` | MIT, weights not fetched |

16,044 files and 2,671,494 lines, every one of them somebody else's and none of
them edited. `scripts/absorb-vendor.mjs` also proved its own gate on the way: the
first dispatch of the run **refused four rows** — `infinigen`, `fishnet`, `mirror`,
`godot-ci` — because the JSON ledger still stopped at R-065 and those plan rows had
no row to match, and the job exited 1 without copying anything. The fix was the
ledger, not the gate: the gate is what makes "a row exists before code is copied"
true of this repository rather than of its authors' intentions.

## Pass 2 — marketing and business development (21 repos)

Read 2026-12-16. GitHub API metadata gave the SPDX id and default branch; the
default branch's git ref gave the commit sha. The four with no licence file or an
AGPL licence were read at that commit. **Seventeen `code`, four `reference`;
nothing ungated.**

| id | repo | licence | commit | verdict | what we take / reason |
|---|---|---|---|---|---|
| R-075 | [oratis/influencex](https://github.com/oratis/influencex) | MIT | `97d3bcc0c650d6702b6c92b1378a380a5617a04e` | `code` | creator discovery, email finding, outreach pipeline, ROI dashboard |
| R-076 | [iftechio/easykol-skills](https://github.com/iftechio/easykol-skills) | none | `ba9f97ef5d250b1accc82f2f0f7057880e675980` | `reference` | no licence file or API licence; no code |
| R-077 | [tigerless-labs/influencer-discovery](https://github.com/tigerless-labs/influencer-discovery) | none | `a56e19fa6d2f450bc20c4d25dc892ede8974e337` | `reference` | no licence file or API licence; no code |
| R-078 | [Crynge/InfluencerHub](https://github.com/Crynge/InfluencerHub) | none | `c3c5b4527ba6cc47f69c35dc61f387af3985320c` | `reference` | no licence file or API licence; no code |
| R-079 | [disit-tech/viral-scout](https://github.com/disit-tech/viral-scout) | MIT | `2647ae10147605b7b349510ee5140502c7f63d88` | `code` | what is viral across Shorts, Reels, TikTok |
| R-080 | [BenAbdou1001/creator-analytics](https://github.com/BenAbdou1001/creator-analytics) | MIT | `3c17dc8638fe3543fc00b3de0ae338652eae4ac6` | `code` | creator numbers archive from CSV exports, MCP shape |
| R-081 | [BilalTariq01/instagram-analytics-mcp](https://github.com/BilalTariq01/instagram-analytics-mcp) | MIT | `82c3017c52915b71fa884ef789edeea86364bbb8` | `code` | read-only Instagram/Facebook analytics via official API |
| R-082 | [twentyhq/twenty](https://github.com/twentyhq/twenty) | AGPL-3.0 | `a87331779ac64add5ec8f72f75d8e553c9245bbf` | `reference` | copyleft, licence text read at commit; **separate optional tool**, standalone only, never vendored |
| R-083 | [krayin/laravel-crm](https://github.com/krayin/laravel-crm) | MIT | `d8f56150214ac5f89f3f6f5fc10e9254e84ec567` | `code` | lead pipeline, quotes, workflows, email inbox (branch `2.2`) |
| R-084 | [Channel-Wise/outreach-wise](https://github.com/Channel-Wise/outreach-wise) | MIT | `36e91b262f568104ce9bf29479bc28d154fde5bb` | `code` | Sheets leads, own-mailbox sequences, stop on reply |
| R-085 | [AbdelftahZowail/Quickly](https://github.com/AbdelftahZowail/Quickly) | MIT | `df59cb62bb22ea983b66c5e33489da930c4427c7` | `code` | cold email, multi-inbox, AI reply classification |
| R-086 | [Bhanuteja005/openprospect](https://github.com/Bhanuteja005/openprospect) | MIT | `6c11160dadfbc826c17dfcb0022ad16b8ed46a44` | `code` | lead scrape, email verify, 0-100 score, 3-email sequence |
| R-087 | [Makeph/coldforge](https://github.com/Makeph/coldforge) | MIT | `2cb96aa98c8e15ceb1cdce19b116e5da610978be` | `code` | local-first research, personalization, CLI + MCP |
| R-088 | [eracle/OpenOutreach](https://github.com/eracle/OpenOutreach) | Apache-2.0 | `4e1b6464e67795e544f2b23269daa8adcd81cd46` | `code` | B2B lead generation agent (licence file is `LICENCE.md`) |
| R-089 | [contactout/campaigns](https://github.com/contactout/campaigns) | MIT | `cd7caa62a9d570b93df8ecf3d41ab34c5a38bd43` | `code` | sequences with open, click, reply, bounce tracking |
| R-090 | [FluidForm-ai/fluiddocs-deck-builder](https://github.com/FluidForm-ai/fluiddocs-deck-builder) | MIT | `cf389f8694b01e8d55350afb5497b1961283b5c7` | `code` | deck builders as skills, single-file HTML deck |
| R-091 | [isatimur/presentation-md](https://github.com/isatimur/presentation-md) | MIT | `4f9edcc9d0fcf46b15cccdb64314d80c0fe11ee3` | `code` | notes to schema-validated deck, editable .pptx |
| R-092 | [NaimiAI/presentation-kit](https://github.com/NaimiAI/presentation-kit) | MIT | `e4af50fc46542dee861ab8ba667d33e9b55bfc00` | `code` | live web proposals, tracked link; local build only, paid hosting left out |
| R-093 | [presenton/presenton](https://github.com/presenton/presenton) | Apache-2.0 | `c048ae2deb641b145c847a78b0b9810eb6a112e3` | `code` | AI presentation generator with API, PPTX, local models |
| R-094 | [SlideSpeak/slide-design-skill](https://github.com/SlideSpeak/slide-design-skill) | MIT | `5e87d8ae71f6306e0c88f4910e6c09114581d91b` | `code` | style-derived 1920x1080 HTML slides skill |
| R-095 | [zwayth/pitchlab](https://github.com/zwayth/pitchlab) | MIT | `ff703852b54651cb7b11b8137ca1d92945df6477` | `code` | text to 10-slide .pptx on local models |

## Pass 3 — web design and creative tools (18 sites)

Read 2026-12-16. Each site was checked for a free/open-source part; where one
exists its repository was gated like Pass 1. **Four `code` (open-source repos),
fourteen `reference` (closed or paid, idea only); nothing ungated.**

| id | site | open-source part | licence | commit | verdict | note |
|---|---|---|---|---|---|---|
| R-096 | [ascii-magic.com/ascii](https://ascii-magic.com/ascii) | [kailashsr38/ascii-magic-art](https://github.com/kailashsr38/ascii-magic-art) | MIT | `b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1` | `code` | 734 animated ASCII pieces and renderer |
| R-097 | [backgrounds.supply/tools/animated](https://backgrounds.supply/tools/animated) | — | — | — | `reference` | path answers 404; no repo or licence; nothing taken |
| R-098 | [whirrls.com](https://whirrls.com) | — | — | — | `reference` | paid Lemon Squeezy pack; idea only |
| R-099 | [profiles.gallery](https://profiles.gallery) | — | — | — | `reference` | closed gallery; assets belong to their companies; idea only |
| R-100 | [designbookmark.com](https://designbookmark.com) | — | — | — | `reference` | closed tool directory; idea only |
| R-101 | [neaticons.com](https://neaticons.com) | — | — | — | `reference` | 201 free icons + $49/$129 paid tiers, no open licence; idea only |
| R-102 | [shotreel.app](https://shotreel.app) | — | — | — | `reference` | freemium closed, Pro $9/mo or $149; idea only |
| R-103 | [refero.design](https://refero.design) | — | — | — | `reference` | closed UI reference gallery; idea only |
| R-104 | [vibrant.design](https://vibrant.design) | — | — | — | `reference` | closed inspiration gallery; idea only |
| R-105 | [inspicado.com](https://inspicado.com) | — | — | — | `reference` | closed design reference gallery; idea only |
| R-106 | [readymag.com](https://readymag.com) | — | — | — | `reference` | closed editorial builder; idea only |
| R-107 | [sceneries.ai](https://sceneries.ai) | — | — | — | `reference` | closed AI image gallery; idea only |
| R-108 | [premotio.com](https://premotio.com) | — | — | — | `reference` | freemium closed, Pro $15; idea only |
| R-109 | [dotforge.vercel.app](https://dotforge.vercel.app) | — | — | — | `reference` | closed dither builder; no licence shown; idea only |
| R-110 | [toolcraft.sh](https://toolcraft.sh) | [pixel-point/toolcraft](https://github.com/pixel-point/toolcraft) | MIT | `1c9e240c3487d9d8f70765d785f85b473235fb92` | `code` | open-source starter kit and UI library |
| R-111 | [dialkit.dev](https://dialkit.dev) | [joshpuckett/dialkit](https://github.com/joshpuckett/dialkit) | MIT | `cb3eddeca28f1116dafeec4dab97700f37f13d07` | `code` | live dial, slider and knob controls |
| R-112 | [slidshift.com](https://slidshift.com) | — | — | — | `reference` | 135 free slides, Pro opens all 1,180; idea only |
| R-113 | [ideogram.ai](https://ideogram.ai) | [ideogram-oss/ideogram-4](https://github.com/ideogram-oss/ideogram-4) | Apache-2.0 | `990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2` | `code` | inference code; hosted API paid and out; **weights link-only** (gated, Ideogram 4 Non-Commercial, never downloaded) |

## Rules this ledger enforces

1. A row exists before code is copied.
2. `reference` means notes and links; the licence text is the reason and is not
   a formality.
3. Weights and models are `link-only`, always.
4. An `ungated` repo is not a maybe; it is nothing.
