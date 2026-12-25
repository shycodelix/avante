# Kanda penthouse audit, 2026-12-25

Read-only pass over the live build at the poses in `SKYHOUSE-INTERIORS.md`, 1440×900,
software WebGL. Calls and triangles are what that one view drew, not a budget. Nothing
here is claimed. "No row" means nobody has filed it yet.

## Visual polish

| Room | Seen | Reuse | Proposed fix | Cost limit | Row |
| --- | --- | --- | --- | --- | --- |
| Foyer (57 calls / 72,108) | Purple contact shadows read as a tint on the pale tile, most clearly under the bench and island chairs | Existing instanced contact shadows | Neutral, darker shadow colour matched to each floor | Same single instanced draw | R-396 |
| Kitchen (77 / 100,635 at the island) | Pendants look lit, but the counter below has no pool of light | Kitchen set's vertex colours | Bake a soft pool under each pendant offline. They have no switch, so no live code | No new light, texture or draw | R-395 |
| Lounge (49 / 83,550) | The reading lantern looks lit, but the chair and floor near it do not change | Lounge set's vertex colours | Same offline bake | Same | R-395 |
| Primary suite (44 / 70,690) | Bed ignored both lamps | Bedroom set's vertex colours | Done in R-348 | No change in calls or triangles | R-348 |
| Primary suite | Marble side tables and books still ignore the lamps. They are baked with the static room | `bedside-light.js` weights | Keep those pieces out of the static merge, or give them the same weights | At most one extra draw. Touches `scene.js`, so after R-482 | No row |
| Primary suite | The cover's side hem has small gaps where the bed frame shows through, and a spike at the foot corner | `scripts/skyhouse/bedroom.py` `drape` | Correct the hem in Blender and export again | Same vertex budget and envelope | No row |
| Bathroom (32 / 52,276) | The mirror is a painted panel with no reflection. This is documented, not a fault | Bath set | Leave until measured reflections are considered | No live mirror by default | R-396 |
| Room 03 studio (24 / 37,288) | The wall neon says 07 while the door, map and prompts say Room 03 | `scripts/skyhouse/studio.py` strokes | Redraw the digits as 03 and export again | Same mesh and draw | No row; settle with R-477 |

## Gameplay and interface

| Where | Seen | Evidence | Row |
| --- | --- | --- | --- |
| Room 03 archive | The panel is a non-modal `div role="dialog"`, so controls behind it stay focusable | Code read, filed earlier; not reproduced in this pass | R-464 |
| All rooms, 844×390 | Map and action buttons crowd each other in landscape | Seen while testing R-483; older than that change | No row |
| Rain walk, 390 | `rain-block-browser.mjs` times out waiting for "under the lanterns" | Same failure on the live build; not in CI | No row |

R-477 stays gated on character and control readiness.
