# absorb-3d-audio / 0001 — the licence gate, and the vendoring run

**Pass:** 1 of 3 — game, 3D and audio.
**Read:** 2026-12-15, widened to all nineteen the same day.
**Outcome:** **nineteen of nineteen gated — twelve `code`, seven `reference`.**
No absorbed line has been copied into an Avante source file, and none may be:
the `code` rows are vendored *whole*, in their own folders, by a run with a
shell. This set is the gate plus the machinery that copies, not a diff of the
engine.

## The reading, in one paragraph

Every repo was read through `GET https://api.github.com/repos/<owner>/<repo>/license`.
The sha recorded in the ledger is the **licence file's git blob sha**, not the
repository commit sha — a blob sha pins the text that was read exactly, and the
ledger says `commit: null` rather than pretending to pin a tree it never saw.
GitHub answers `spdx_id: NOASSERTION` for four of the nineteen; each of those was
read by eye and classified here with the reading written down, because
"NOASSERTION" is not a verdict.

## The twelve `code` rows

| id | repo | licence | what it is for |
|---|---|---|---|
| R-056 | nem0/LumixEngine | MIT | editor and engine techniques for the 3D side: how its editor drives the scene, not its whole architecture |
| R-057 | armory3d/armory | zlib/libpng (NOASSERTION text) | engine techniques and the Blender-side integration split |
| R-059 | IvanMurzak/Unity-MCP | Apache-2.0 | the *shape* of an editor-control tool: a named command list, explicit safe limits, one confirm before a write |
| R-061 | keijiro/AICommand | Unlicense | command-palette shape for editor actions |
| R-063 | Zylann/godot_voxel | MIT | voxel storage and streaming: how a chunk is held, when it is rebuilt, what stays resident |
| R-064 | marian42/wavefunctioncollapse | MIT | the solver and its adjacency rules — the part that is maths, small and worth having exactly right |
| R-065 | suno-ai/bark | MIT + `link-only` weights | non-verbal sounds in speech, as an idea for Ava's voice. Weights are a URL here, never a download |
| R-066 | princeton-vl/infinigen | BSD-3-Clause | procedural world rules |
| R-067 | FirstGearGames/FishNet | Apache-2.0 | ideas only for game netcode |
| R-068 | MirrorNetworking/Mirror | MIT | ideas only for game netcode |
| R-069 | abarichello/godot-ci | MIT | CI workflow shape for a Godot build |
| R-074 | riffusion/riffusion-hobby | MIT + `link-only` weights | the shape of real-time audio generation; the model is a link to Hugging Face and is not fetched |

## The seven `reference` rows, and the reason in one line each

- **R-058 SpartanEngine** — source-available, not open source: free for
  non-commercial use, but a commercial release needs a written agreement and owes
  a royalty above $1M lifetime revenue. Avante ships; that case is not available.
- **R-060 unreal-engine-mcp** — the licence API answers 404 and no licence file
  exists. No permission at all means no code.
- **R-062 laigter** — GPL-3.0. Its map-generation maths is read, then re-derived
  from the published normal-from-height algorithm.
- **R-070 BespokeSynth** — GPL-3.0. The modular-synth graph is read, then
  re-derived.
- **R-071 helio-sequencer** — GPL-3.0. Tracker timing is read, then re-derived.
- **R-072 Roblox/cube** — *CUBE3D Research-Only RAIL-MS License*. It names
  "Cube3d-v0.1 and related inference code" as the licensed artifacts and defines
  Permitted Purpose as "academic or research purposes only"; its use restrictions
  also forbid reverse-engineering the training data.
- **R-073 nv-tlabs/LLaMA-Mesh** — the *NVIDIA License*, §3.3: the work and its
  derivatives "only may be used or intended for use non-commercially", where
  non-commercial means research or evaluation only. It also carries the Llama 3.1
  Community Licence.

Two of those were believed permissive at the start of the pass (BespokeSynth,
helio-sequencer) and two were merely "untouched" (cube, LLaMA-Mesh). Reading the
text is what moved them, which is the whole argument for a gate that reads rather
than a list that assumes.

## Why there is still no diff of the engine

The absorb rule is that an absorbed repo keeps its own original code and licence
whole, in its own folder — never copied into Avante's MIT files. So the deliverable
of a pass is not a patch hunk; it is `vendor/<slug>/`, one folder per `code` row,
with the repo's own `LICENSE` and a `PROVENANCE.md` naming the source URL, the
commit sha and the ledger row that allowed it.

That is a copy of a tree, which needs `git clone`, which needs a shell, and this
work runs on a device with no shell. So the copy happens in
`.github/workflows/absorb-vendor.yml`, on the same branch:

```
node scripts/absorb-vendor.mjs            # every row of registry/absorb-vendor.json
node scripts/absorb-vendor.mjs --check    # what is missing, writes nothing
node scripts/absorb-vendor.mjs --only lumix,godot-voxel
```

The script's first act is a gate of its own: it reads
`registry/absorb-ledger.json` and **exits 1** if a planned slug's verdict is not
`code` (`absorb-vendor: refusing <slug> — ledger says <verdict>`). A mistyped plan
cannot smuggle GPL into the tree, and that is not a comment — it fired on the
first run, when the JSON ledger still stopped at R-065 and four plan rows had no
row to match. The fix was the ledger, not the gate.

## Lines

This set adds data and one script; it removes nothing, because a gate has nothing
to delete. It is also **not** the kind of change that can be halved: the ledger is
the rule, the JSON is what a check can read, and the script is the only thing that
can act on either.

The `vendor/` folders are the opposite case — they are other projects' code at
full size, and the honest line count is "all of it, unedited". Any line count of
Avante's own source that this pass changes is **zero**.

## Speed

**No speed target.** Nothing in this pass runs at frame time; no engine code was
added, so there are no before-and-after numbers, and printing any would be
inventing them. The one timing that exists is the CI job's wall clock, which is
clone time for other people's repositories and says nothing about Avante.

## What the user must decide

1. **Vendoring costs disk.** Twelve trees, several of them large (`armory` and
   `infinigen` especially). If the answer is "not all of them", say which, and the
   run takes `--only`.
2. **Whether `vendor/` belongs on `master` at all**, or only on the absorb branch
   until a technique has been re-written in Avante's own code. The rule that
   matters is already enforced either way: nothing in `vendor/` is edited.
3. **Passes 2 and 3 are not started.** Their patch directories do not exist,
   because an empty set is a claim that a pass happened.
