---
name: open-3d-skills
description: Build a Three.js scene with materials, lighting, controls and a 3D asset checklist.
source: https://github.com/Moh4696/open-3d-skills
commit: abb53d2322de84e18c644c4fb43bbddd2cb6ca7e
licence: MIT
---
# Open 3D skills

Use when a page or scene needs a Three.js model, product view or animated 3D object.

- Define the scene goal and the hero object; one hero, minimal props.
- Set the scene contract: camera, field of view, background, renderer size and pixel ratio cap.
- Light with intent: key, fill, rim; add environment only if it earns its download size.
- Materials and geometry: dispose what you create, reuse geometries/materials, keep draw calls low.
- Controls: orbit only where the user needs it; set limits and keep scroll/page behaviour usable.
- Import compatible 3D assets, but check the asset licence and file size before adopting it.
- Verify at 390 and 1440, check frame cost and that the canvas never causes horizontal overflow.
- Pin Three.js and use the project's existing version if present.

Adapted from Moh4696/open-3d-skills (MIT) at commit abb53d23; checklist only, no scene code copied.
