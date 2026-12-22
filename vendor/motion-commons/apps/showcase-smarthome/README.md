# HABITAT

A Next.js 16 App Router showcase for a smart home company, built on `@motion-commons/motion`.

All code, copy, and art direction in this app are original. The layout, type system, product names, device list, and vector drawings were written for this showcase. No components, images, fonts, or design ideas were borrowed from anywhere, so no source links are needed beyond the library credit in the page footer.

## What is here

- A word-split hero statement with `TextReveal` and ruled `Reveal` blocks, plus a detailed SVG house section with kettle, sofa, stair, lock, hub, device callouts and dimension lines.
- A pinned day cycle: `PinnedSection` holds the stage while MORNING / EVENING / AWAY layers swap. Each layer is absolutely stacked; the outgoing layer drops to opacity 0 with `pointer-events: none` before the incoming one fades in, so no copy ever overlaps.
- A device story: `ImageReveal` uncovers three SVG device plates (dial thermostat, lamp with light cone, keypad lock with bolt). Each plate carries its own caption and engineering notes.
- A local-control scrub: `ScrollScrub` links twelve named devices on a drawn Thread topology map and counts the nodes as they join. The cobalt accent runs through the links, nodes, rules and readout.
- A specification table with a drawn hub diagram (ports, LEDs, antenna, dimension line) and the real copy: 12 devices, 03 scenes, local control, 2.4 GHz Thread.
- A footer credit with links to the Motion Commons index, the GitHub repository and the sponsor page.

## Type and colour

Display: Space Grotesk. Text: Inter. Labels and figures: IBM Plex Mono. All three are self-hosted through `next/font/google`. Body copy is at least 16px and labels are at least 11px. The palette is off-white, ink and one cobalt accent; every visual is drawn from flat SVG/CSS solids and rules, with no gradients, glows, shadows or external images.

## Run

```bash
npm run dev -w @motion-commons/showcase-smarthome
```

Other scripts: `build`, `start`, `typecheck`.
