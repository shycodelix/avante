# R-208 · A working counter in Kanda Afterlight

The scene uses metres. Blender 4.3.2 builds the west run from primitives and
original NumPy textures. No input assets or runtime baking. See the
skyhouse-prep record in licenses.json. Ship the checked GLB unchanged to
Shy's public/assets/skyhouse/prep.glb. A fresh Blender export can reorder
triangle indices, so compare geometry and render as well as recording the
digest of the shipped copy.

    blender -b -t 1 --factory-startup --python-exit-code 1 --python scripts/skyhouse-kitchen.py -- public/assets/skyhouse/prep.glb
    node --test scripts/test-skyhouse-kitchen.mjs
    node scripts/check-licences.mjs

Use one atlas material for the 2.90 m run. For editable source maps,
append `--maps` after an output filename in a scratch folder. The normal
map holds tangent-space glaze relief. The separate finish map holds
roughness in green. The Blender process evaluates the fixed light from
these fields, then exports a single 1024 × 512 PNG with vertex bounce
and KHR_materials_unlit. No view-dependent gloss or live shadow pass.
The first four-texture PBR trial raised the 390 px prep-view median
from 50.1 ms to 166.6 ms on SwiftShader. Do not use that trial GLB.
Bake the existing strip's warm spill into the atlas and distance-based
contact shading into the stone. The 31 × 49 cm board sits on the 964 mm
surface. Keep all prep tools between the sink and the oven. The loader
must exclude this material from a second lighting bake, clean up late loads,
and leave the original appliances usable even on a missing GLB. No new
interactive target, simulation step, light or collision body.

## Eye-level review and remaining rooms

Use the exported /penthouse/ with dressing and avatar ready, eye height
1.62 m, no movement, standard evening light. Compare the same x, z, yaw,
pitch in radians. Use 390 × 844 and 1440 × 900 CSS pixels with DPR 2
for captures. Time separately at DPR 1. Record actual buffers and the
canvas calls and triangles after the 1.5 s counter refresh. Warm for six
frames and ≥1.75 s then record 20 rAF intervals, nearest-rank p50/p95.
Use ordinary inputs for the separate gameplay test. Run the fridge to
oven and back, wait for cooling, walk out, cross a hinged door and exit.

| Room | Pose | Inventory and next pass |
|---|---|---|
| Foyer | .7,6.35,−1.55,−.1 | Lift, bench, runner, plant, console. Add key tray and coat storage clear of lift. |
| Kitchen | −6.97,4.52,−.48,−.21 | Fridge, microwave, sink, drawers, coffee island and dining. Finish west prep. Check the task light from −6.66,1.79,−1.57,−.27. |
| Lounge | .4,−1.8,−.98,−.12 | Sofa, chair, table, book, TV and rug. Refine upholstery seams and reading light. Floor belongs to R-165. |
| Suite | 2.9,−3.3,.86,−.13 | Bed, runner, lamps and wardrobe. Layer bedding and give storage depth. |
| Bath | 2.9,−.45,1.55,−.18 | Shower, WC, vanity. Add towel rail, soap and wet-zone junctions. |
| Studio | 3,3.8,2.18,−.12 | Desk, monitor, speakers, camera and archive. Route cables and add desk wear clear of Room 07 prompts. |
