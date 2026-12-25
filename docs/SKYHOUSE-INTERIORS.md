# Afterlight · R-224

Original MIT work by Shycodelix and Avante contributors. No game rips, reference
images, third-party geometry, fonts or image textures. All geometry is in metres.
The previous [west kitchen](SKYHOUSE-KITCHEN.md) stays intact. These are sets
for the existing room renderer, with no collision mesh, prompt or game state.

## Rebuild and verify

With Blender 4.3.2 and its bundled Python, run from the Engine root

    for room in bedroom bath studio entry kitchen lounge; do
      blender -b -t 1 --factory-startup --python-exit-code 1 --python scripts/skyhouse/author.py -- "$room" "public/assets/skyhouse/$room.glb"
    done
    node --test scripts/test-skyhouse-{interiors,kitchen}.mjs
    node scripts/check-licences.mjs

Each source in scripts/skyhouse uses the shared author script to project a small
padded atlas, approximate key, rim and material response offline and write
corner colours. Blender can reorder vertices during export. Validate the geometry
and copy the reviewed GLBs byte for byte. A single unlit primitive per room
keeps the shading fixed, including the spa's simulated smoked glass. There is
no live mirror or ray tracing. The apartment's original contact planes,
switchable lamps, moving cover, TV, oven, shower, speakers and PC stay live.

| Set | Purpose and clearance |
| --- | --- |
| Bedroom | Upholstered bed within the 2.26 × 2.55 m envelope, layered linens, bedside drawers, pleated curtains and moon triptych. Replace the shell only after load. |
| Bath | Stone shower wall, refill station, towel rail and backlit vanity clear of the tap and shower positions. |
| Studio | Room 07 listening wall, record sleeves, monitors, headphones and a worktop return behind the PC. |
| Entry | Coat rack, brass hooks, framed relief and lit catchall clear of the key and elevator call. |
| Kitchen | Island pendants, dishes and drinks clear of the espresso machine, drop point and west prep run. |
| Lounge | Reading lantern, throw, tray and audio accents. No floor changes. |

## Playback check

Use the first-person camera at 1.62 m. Match x, z, yaw and pitch in radians.
Keep DPR and buffer equal for each pair. After asset readiness and warm-up
record frame intervals, draw calls and triangles. Keep software and hardware
measurements separate. Walk from the foyer to the fridge and oven, return the
tray, cross the lounge to bed, test the lamp, enter and leave the bath and
use the Studio PC and archive. Compare both map coordinates and focus on
return. Repeat with touch and with all six optional meshes returning HTTP 404.

| View | x | z | yaw | pitch |
| --- | ---: | ---: | ---: | ---: |
| Entry | .7 | 6.35 | -1.55 | -.1 |
| Prep | -6.66 | 1.79 | -1.57 | -.27 |
| Kitchen | -6.97 | 4.52 | -.48 | -.21 |
| Island | -3.37 | 4.26 | -.48 | -.174 |
| Lounge | .4 | -1.8 | -.98 | -.12 |
| Bedroom | 2.9 | -3.3 | .86 | -.13 |
| Bath | 2.9 | -.45 | 1.55 | -.18 |
| Studio | 3 | 3.8 | 2.18 | -.12 |
