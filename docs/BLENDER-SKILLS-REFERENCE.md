# Blender Skills reference and PS2 static asset handoff (R-579)

**Decision:** reference only. This is a source-pinned catalog and an original
asset handoff checklist. It does not install skills, copy reference files, add
MCP tools, grant runtime authority, install or download assets, execute
Blender, or change Kanda, Room 03, R-473, R-477, R-571, R-478 or R-482. No
speed target exists for this item and no speed claim is made.

## Source attribution and rights separation

- Upstream: [arjun988/blender-skills](https://github.com/arjun988/blender-skills)
  at snapshot v2.2.0, commit
  [`a681018a9acf664e9e0d3a23f4581aa7e774fae0`](https://github.com/arjun988/blender-skills/tree/a681018a9acf664e9e0d3a23f4581aa7e774fae0).
- [Canonical tree](https://api.github.com/repos/arjun988/blender-skills/git/trees/a681018a9acf664e9e0d3a23f4581aa7e774fae0?recursive=1),
  [MIT licence](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/LICENSE)
  and [README](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/README.md).
  The tree shows 95 canonical `SKILL.md` files, 175 Markdown reference files,
  and a duplicated `.cursor/skills` mirror of the same tree; the README and
  manifest say 95 skills (a link card said 94). This document records the 95
  canonical IDs once and does not mirror the duplicate Cursor tree.
- MIT covers the upstream repository's instructions and Markdown. It does not
  grant rights to a mesh, texture, photo, model or other asset produced with or
  referenced by those instructions. Asset-specific rights stay separate: each
  asset needs its own source, creator, licence, modifications and digest.
- The NVIDIA SimReady example below is **CC BY 4.0**, not MIT and not CC0. Do
  not import it into a CC0-only catalog, present CC BY as CC0, or treat a
  package manifest, GLB extension or path-coverage check as creative-credit
  proof.

## Canonical skill ID index (95 unique IDs)

Each ID is the directory name of one `.claude/skills/<id>/SKILL.md` at the
commit above. This is an index, not executable skill installation.

```text
analog-found-footage-horror animation anime-style apocalypse-worlds archviz
asset-optimization biome-worlds blender-director blender-modeler body-horror-style
brutalist-mood camera-cinematography cartoon-style character-archetypes character-artist
chibi-style cloth-sim collision-proxy comic-book-style compositing
cosmic-eldritch-horror cozy-wholesome-mood creature-artist dark-gritty-mood dream-surreal-mood
dream-weirdcore-style environment-artist export-pipeline fantasy-worlds folk-horror-style
frutiger-aero-style genre-action-combat genre-card-party-idle genre-metroidvania-roguelike genre-narrative-vn
genre-open-world-sandbox genre-puzzle-platformer genre-racing-sports genre-rpg genre-shooter
genre-soulslike genre-stealth genre-strategy-sim genre-survival geometry-nodes
godot-export hair-groom hand-painted-style hard-surface hd-2d-style
historical-worlds horror-style indie-horror-aesthetics isometric-style lighting
liminal-space-style lod-pipeline lookdev lowpoly-style manga-style
mascot-puppet-horror materials meshy-3d minimalist-style neon-retrofuturism
noir-style painterly-style physics-sim pixel-art-style procedural-modeling
prop-artist psx-horror-style qa-review realistic-style rendering
retopology retro-16bit-style retro-8bit-style rigging scene-assembly
sci-fi-punk-worlds sculpting set-dressing stop-motion-craft-style stylized-style
texture-workflow unity-export unreal-export uv-workflow vector-style
vegetation-artist vehicle-artist vfx-fx visual-console-eras voxel-style
```

## Curated PS2 static asset handoff sequence

Adapted as original project guidance from the upstream
[blender-director](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/.claude/skills/blender-director/SKILL.md),
[export-pipeline](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/.claude/skills/export-pipeline/SKILL.md),
[qa-review](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/.claude/skills/qa-review/SKILL.md),
[validation checklist](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/.claude/skills/references/validation-checklist.md)
and [PS2 cues](https://github.com/arjun988/blender-skills/blob/a681018a9acf664e9e0d3a23f4581aa7e774fae0/.claude/skills/visual-console-eras/references/ps1-ps2.md).
The upstream PS1/PS2 note is only a short visual cue: PS1 used affine
textures, low polygons, vertex-join cracks and little mip handling; PS2 allowed
more triangles with still crunchy texture detail, early bloom and limited
shaders. That is art-direction context, not a hardware limit or measured Kanda
budget.

1. **Declare source and rights first.** Record asset ID, author/origin, licence
   and licence link, source commit/path, source digest, and any changes. A
   synthetic fixture is labelled synthetic. MIT instructions do not grant asset
   rights; CC BY needs attribution and change notes; CC0-only manifests accept
   only CC0 assets.
2. **Declare real-world metres and expected bounds.** State units (metres),
   up axis, intended size and expected min/max bounds before export. A 100x
   scale error is a blocker, not a style choice.
3. **Declare facing and pivot.** State the expected forward axis, the pivot
   point (for example floor-contact centre for a static prop) and at least one
   distinct asymmetric marker. A symmetric box cannot prove facing; the marker
   must flip or move when the axis, facing or pivot is wrong.
4. **Set project-specific budgets.** Declare byte, triangle and material
   budgets, plus texture edge and self-contained rules, for this target. Do not
   reuse a source package size as a browser budget. The R-579 synthetic fixture
   uses an advisory fixture budget of 16 KB, 64 triangles, 2 materials and a
   256 px texture edge; that is not a measured Kanda threshold.
5. **Export offline and record export identity.** A successful export records
   format, file path, SHA-256, byte count, triangle count, material count and
   generator/export identity. Export success alone proves only that bytes were
   written.
6. **Observe the target loader separately.** Target import must be a distinct
   observation: loader/results, measured bounds in metres, observed facing and
   asymmetric marker, pivot, texture/material observations, external requests
   and self-contained status. Keep target-loader result distinct from export
   success. If the local target loader or browser is unavailable, record the
   weaker check honestly (fixture parser only) and never claim a loader or
   visual pass.
7. **Accept or fail closed.** Require a complete matching receipt. Isolate and
   reject a 100x scale, reversed axis/facing, wrong pivot, missing or
   inconsistent provenance/source digest, budget breach, missing or
   inconsistent receipt, and export-success-only evidence misrepresented as
   imported.

The existing Kanda paths stay unchanged: at Engine `932b3243` and Shy
`1dd3c8b1`, `scripts/skyhouse/author.py` already exports transformed original
baked sets with deliberately omitted normals, and `lib/penthouse/prep.js`
demand-loads with independent simulation and fallback. Room 03 uses its own
deterministic JavaScript authoring and `--check`, not Blender. A synthetic
fixture receipt does not execute Blender and is not game or visual proof.

## Texture proof gaps and synthetic fixture check

At pinned Shy `2426d5216974c8c16cd48a4bd8dcfda3e8f5095d`:

- [`verify-3d-assets.mjs`](https://github.com/shycodelix/shycodelix-site/blob/2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/scripts/verify-3d-assets.mjs#L23-L66)
  targets only the
  [CC0 open-world manifest](https://github.com/shycodelix/shycodelix-site/blob/2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/public/assets/open-world/manifest.json).
  [Kanda's manifest](https://github.com/shycodelix/shycodelix-site/blob/2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/public/assets/kanda/manifest.json)
  is a separate path outside that default check.
- [`verify-glb-parse.mjs`](https://github.com/shycodelix/shycodelix-site/blob/2426d5216974c8c16cd48a4bd8dcfda3e8f5095d/scripts/verify-glb-parse.mjs#L13-L24)
  substitutes a 1x1 stub image, so it is not real texture decoding or visual
  proof. A GLB may also reference external resources per the
  [glTF GLB specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#glb-file-format-specification);
  a `.glb` extension does not prove contained textures.

The R-579 original synthetic asymmetric prop fixture therefore checks the exact
accepted GLB bytes for embedded pattern PNG data, no external resource
references, no extra asset requests, measured bounds, facing marker and pivot.
Local negatives with missing or invalid image bytes, a 1x1 stub, or a relative
external texture URI must not earn visual acceptance or fetch resources. In
this run no local browser or GLTFLoader target runtime is installed, so the
recorded result is offline parser/fixture verification only, not browser render
or visual capture. A later real prop needs actual target-loader import and, if
claimed visually, captured matched proof.

## NVIDIA SimReady reference addendum

Reference-only provenance, separately reviewed on Dec 28:

- Official dataset and pinned revision:
  [nvidia/simready-assets](https://huggingface.co/datasets/nvidia/simready-assets/tree/c87614185fef57102b9c9dc1d44b5fa7a2a5d844)
  at `c87614185fef57102b9c9dc1d44b5fa7a2a5d844` lists 3,285 USD entries and
  about 506 GB under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Single example package:
  [grocery_condiment_pepperShaker_a01](https://huggingface.co/datasets/nvidia/simready-assets/tree/b11d3920b1f7c9a3836080c38f8c56aa36b70f5a/grocery_condiment_pepperShaker_a01)
  at its separate path-specific revision
  `b11d3920b1f7c9a3836080c38f8c56aa36b70f5a`, about 28.5 MB (root 9,359 B,
  geometry payload 1.53 MB, four PNG maps 13.31 MB per published metadata).
  Its [pinned licence metadata](https://huggingface.co/datasets/nvidia/simready-assets/blob/b11d3920b1f7c9a3836080c38f8c56aa36b70f5a/grocery_condiment_pepperShaker_a01/.metadata/LICENSE.txt)
  and [package manifest](https://huggingface.co/datasets/nvidia/simready-assets/blob/b11d3920b1f7c9a3836080c38f8c56aa36b70f5a/grocery_condiment_pepperShaker_a01/com.nvidia.simready.packaging.json)
  were checked for CC BY 4.0; the
  [BOM](https://huggingface.co/datasets/nvidia/simready-assets/blob/b11d3920b1f7c9a3836080c38f8c56aa36b70f5a/grocery_condiment_pepperShaker_a01/.metadata/com.nvidia.simready.packaging.bom.json)
  gives source hashes, not independently verified downloaded bytes. The package
  was not fetched, converted or used here.
- A future independently authorized Claude-owned visual pass may consider at
  most one ordinary unbranded static kitchen prop only after R-579 synthetic
  proof and all current Kanda ownership/visual gates. Before any download it
  must verify per-item and constituent rights, exact credit and notices,
  attribution with changes/licence/source, size budget and original-game fit.
  A representative small-GLB target (for example 100-250 KB and 128-256 px
  texture if suitable) is advisory, not a measured result or required
  threshold. Require a self-contained derived GLB, actual existing target-loader
  import with measured bounds, metres, facing/pivot, texture/material, byte,
  triangle and material budgets, exact provenance/digests, preserved static
  fallback and collision/game state, and source/licence/change credit in the
  actual Kanda manifest/provenance, LicencesPanel and generated notices. USD
  physics/schema is not authority for Kanda simulation. No bulk download, raw
  USD runtime, dependency, provider or consumer change follows.

## Offline evidence and limits

`scripts/test-blender-skills-reference.mjs` checks this catalog and the scoped
lesson. `scripts/test-blender-asset-receipt.mjs` checks the original synthetic
fixture and receipt under `scripts/fixtures/blender-asset-receipt/`. Existing
local Ava ask/search scopes the R-579 sources to relevant Blender/PS2 asset
handoff questions and keeps unrelated conversation, model/subscription prompts,
Clipfarm video requests and existing floor-specific lessons out. This is
offline evidence only: no Blender run, no game visual proof, no live target
loader, no external asset installed and no speed target or claim.
