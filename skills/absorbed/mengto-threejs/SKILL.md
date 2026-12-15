---
name: mengto-threejs
description: Light and stage a Three.js workspace so the object reads clearly.
source: https://github.com/MengTo/Skills
commit: f83641b8d988b3fb63e20365fd3d47d9cb29dbb7
licence: MIT
---
# Light a Three.js workspace

Use when a 3D object is hard to read: flat shading, muddy shadows or a busy stage.

- Start with one object and an empty, controlled backdrop.
- Set three lights: a warm key at an angle, a cool rim to separate edges, a soft fill or environment.
- Match light intensity to material roughness/metalness; test both sides of the object.
- Add contact shadow or a simple floor only if it grounds the object.
- Keep the camera and orbit limits stable; do not hide the object behind UI.
- Check the silhouette, reflections and frame cost at mobile size.
- Use the project's pinned Three.js; do not add a second 3D runtime.

Adapted from MengTo/Skills 3d/light-a-threejs-workspace (MIT) at commit f83641b8; rules only.
