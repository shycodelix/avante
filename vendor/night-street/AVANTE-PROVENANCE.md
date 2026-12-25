# Provenance

This folder holds selected whole, unmodified MIT source files from `https://github.com/StarKnightt/night-street` at pinned commit `15685fe5011d4645e27b68e68547912ae7f0f327` on `master`, kept as its own component-scoped part of Avante Engine.

- Repo: https://github.com/StarKnightt/night-street
- Branch: master
- Pinned commit: 15685fe5011d4645e27b68e68547912ae7f0f327
- Licence: MIT (LICENSE)
- Licence sha256: fe0317b05d6938c3804ab94a6e0145e28aae9ab92738cd5e883640c61840f42f
- Date: 2026-12-22
- Files:
  - `src/world/signage.ts` — projecting blades, bracket and enamel plates (`emitSignage`, `SIGN_KIND`)
  - `src/scene/haze.ts` — direction-dependent haze, phase function and sky port
  - `src/scene/materials.ts` — `dampField`, wet darkening and roughness mixing
  - `src/scene/signs.ts` — procedural stroke letterforms and trade word list
- Used by: `packages/avante-engine/src/night-street.js`, a compact port consumed by the Kanda lane for static projecting signage merged into existing materials, a deterministic fog tint, and wet darkening/roughness. No source file is copied into Avante MIT source. No animation state is added; draw calls stay unchanged.

Do not edit files here. Re-vendor at a new pinned commit instead.
