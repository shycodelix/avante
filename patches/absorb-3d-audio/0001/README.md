# absorb-3d-audio / 0001 — the licence gate, and why this set carries no code

**Pass:** 1 of 3 — game, 3D and audio.
**Read:** 2026-12-15.
**Outcome:** ten of nineteen gated; **no code vendored**, and no patch hunks,
because nothing may be copied yet.

## Why there is no code in this set

Two reasons, and neither is a shortcut.

1. **Eleven of nineteen are `reference`.** `PanosK92/SpartanEngine` is
   source-available with a commercial-use ban and a royalty above $1M;
   `flopperam/unreal-engine-mcp` has no licence file at all; `azagaya/laigter`
   is GPL-3.0, which would carry Avante's MIT files under GPL. The other seven
   were not reached, so they are `ungated` and nothing may be taken from them.
   Copying any of them into this repo would break the absorb rules.
2. **The ten that are `code` still have to be vendored, not retyped.** Each goes
   into its own folder with its licence and provenance intact, whole. That is a
   copy of a tree, and this pass had no clone: the only tools here read files and
   write files, with no shell and no `git clone`. Retyping three thousand lines
   of a voxel module from memory would not be "the repo kept whole", it would be
   a paraphrase with a licence notice on it, which is worse than nothing.

So this set is the gate itself: `docs/ABSORB-LEDGER.md` and
`registry/absorb-ledger.json`, rows R-056…R-065. A later pass that *can* clone
adds `vendor/<name>/` for each `code` row and links back to it here.

## The ten gated rows

| id | repo | spdx | verdict |
|---|---|---|---|
| R-056 | nem0/LumixEngine | MIT | `code` |
| R-057 | armory3d/armory | zlib/libpng (NOASSERTION text) | `code` |
| R-058 | PanosK92/SpartanEngine | custom, non-commercial | `reference` |
| R-059 | IvanMurzak/Unity-MCP | Apache-2.0 | `code` |
| R-060 | flopperam/unreal-engine-mcp | none (404) | `reference` |
| R-061 | keijiro/AICommand | Unlicense | `code` |
| R-062 | azagaya/laigter | GPL-3.0 | `reference` |
| R-063 | Zylann/godot_voxel | MIT | `code` |
| R-064 | marian42/wavefunctioncollapse | MIT | `code` |
| R-065 | suno-ai/bark | MIT | `code` + `link-only` weights |

## What each `code` row is for, when it is vendored

- **LumixEngine (MIT)** — editor and engine techniques for the 3D side: how its
  editor drives the scene, not its whole architecture.
- **armory3d/armory (zlib)** — engine techniques and the Blender-side integration
  split. zlib keeps the attribution requirement and nothing else.
- **Unity-MCP (Apache-2.0), AICommand (Unlicense)** — the *shape* of an editor
  control tool: a named command list, explicit safe limits, and one confirmation
  before anything writes a file. This is the part worth copying into Ava's
  editor-control tools; the runtime stays ours.
- **godot_voxel (MIT)** — voxel storage and streaming: how a chunk is held, when
  it is rebuilt, what is kept resident.
- **wavefunctioncollapse (MIT)** — the solver and its adjacency rules: the part
  that is maths, which is small and worth having exactly right.
- **bark (MIT, weights link-only)** — non-verbal sounds in speech, as an idea for
  Ava's voice. The weights are a URL in this set and are never downloaded.

## Reference-only, and the reason in one line each

- **SpartanEngine** — non-commercial without an agreement; a commercial release
  would owe a royalty. Not compatible with an MIT repo that ships.
- **unreal-engine-mcp** — no licence file, so no permission at all.
- **laigter** — GPL-3.0 is copyleft; its map-generation maths is read, then
  re-derived from the published normal-from-height algorithm.

## Lines

Added: `docs/ABSORB-LEDGER.md` (98), `registry/absorb-ledger.json` (168), this
README. Removed: none — a gate deletes nothing.
**This change cannot be halved**: it is two data files and one explanation, and
each half of it is load-bearing (the ledger is the rule, the JSON is what a check
can read).

## Speed

**No speed target.** Nothing here runs at frame time; no code was added to the
engine, so there are no before and after numbers to print, and printing any would
be inventing them.

## Model used

Kimi k3.1 pro, in this chat. No lane was routed; no ensemble was spent.

## What the user must decide

1. **Nine repos in Pass 1 are ungated** (`Roblox/cube`, `LLaMA-Mesh`,
   `infinigen`, `BespokeSynth`, `helio-sequencer`, `riffusion-hobby`, `Mirror`,
   `FishNet`, `godot-ci`). Gate them first, or drop them from the pass.
2. **Vendoring needs a clone.** If a later run has a shell, it can publish the
   real thing: `vendor/lumix/`, `vendor/godot_voxel/`, `vendor/wfc/`, each whole,
   with its licence file and a `PROVENANCE.md` naming the commit.
3. **Passes 2 and 3 are not started.** Their patch directories do not exist,
   because an empty set is a claim that a pass happened.
