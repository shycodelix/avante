# Feedback pass - what makes the projects better (Andy, 2026-12-09 10:10)

This is a review, not a rewrite. Work through it in order, and for each item either do it or say in one line why not. Nothing here overrides the zero-downscale rule: keep every asset at native resolution and full devicePixelRatio.

## 0. Process (do these first - they save the most time)
1. **Small passes, not giant ones.** One clear goal per turn, verified and committed before the next. A 4,000-second turn that stops at 80% teaches us nothing; four 15-minute passes land four things.
2. **Keep main always shippable.** Never leave a half-swapped asset set on `main`. Do the swap on a branch, prove it with captures, then merge.
3. **Split the deploys.** The world (3D, heavy, experimental) should deploy separately from the pages `/`, `/links/`, `/os/desktop/`. A broken `Hero.glb` must not take down the thing people click first.
4. **Mobile is the primary target, not the fallback.** Andy opens everything on an iPhone. Every capture set starts at 390 wide; desktop is the second check.
5. **Definition of done for every piece:** a gate that fails when it breaks, a capture at 390 and 1440, a commit, a deploy, and one line to Andy.

## 1. shycodelix-site
### Look and world
6. **Lighting is the cheapest big win after the asset swap.** One real HDRI (`PMREMGenerator` + `scene.environment`), one sun with a soft shadow camera fitted to the visible area, `ACESFilmicToneMapping`, exposure around 1.0, and a fog colour matched to the sky. Set a fixed time of day (warm late afternoon) and stop changing it per scene.
7. **Materials:** every surface needs roughness variation and a normal map. Flat roughness is what reads as plastic even with good models.
8. **Reflections:** a phone screen, a window, or a wet road that reflects the sky sells the scene. Add one reflective surface and a cheap `CubeCamera` or a screen-space pass, not both.
9. **Ground the props properly.** Every prop's `bbox.min.y` within 2 cm of the floor, nothing floating, nothing intersecting a wall. Automate it as a gate, not an eyeball check.
10. **Sound.** A quiet room tone, footsteps, a car engine. Web Audio, muted by default, one toggle in the pause menu. Silence reads as a demo; sound reads as a place.
11. **Camera weight.** Add a small amount of smoothing and a slight FOV push when moving. Two lines of code, big change in feel.
12. **Collision honesty.** If a wall stops the player, the camera must not pass through it. Test the four obvious spots: door, window, bed, car.

### HUD and controls
13. Tooltips hidden by default, one prompt at a time, and only near a real trigger. Safe areas respected on iOS.
14. Touch controls 44 px minimum, no key glyphs anywhere on a phone, and a sensitivity slider that sticks.
15. **In-game phone** (`Up` / `P`): map, missions, music, settings. One screen, three tabs, real buttons.
16. Pause menu holds every preference: quality profile, PSX toggle (default OFF), sound, sensitivity.

### Desktop OS (`/os/desktop`)
17. **Real file work:** upload from the device, download back out, drag a file between two Finder windows, rename inline, Quick Look preview on space.
18. **Sandbox hygiene:** a "reset sandbox" button, and export/import the whole file store as one JSON file. A sandbox you cannot reset is not a sandbox.
19. **State restore:** reopen the same windows after a reload. People expect a desktop to remember.
20. **Window behaviour:** snapping to halves and quarters, double-click title to zoom, close/minimise/zoom on every window, and a Window menu that lists them.
21. **A real About dialog** and a working clock in the menu bar (it exists - check it ticks).
22. **Accessibility on the desk:** full keyboard navigation, visible focus rings, and reduced-motion respected.

### Games and tools
23. Finish `wangan` first, with save migration from `WMMTD_XYZ.EXE`, then `AVANTE_ARENA` and `LANE_CLASH`. One finished game beats three half ones.
24. Local high scores with a name prompt, so there is a reason to replay.
25. `TOOLS`: unit tests for the sensitivity maths (`0.382 @ 1600 DPI`, `1.2145892`, `0.094`, `39`), and a one-line explainer under each tool.

### Content and trust
26. **Proof over claims.** Three case studies with real numbers (an event, a clip set, a build). "Open to work" is a claim; a case study is evidence.
27. A **showreel** cut in clipfarm, 60 seconds, on the home page. That also proves clipfarm works.
28. One call to action per page. Right now a reader has several choices and no obvious one.
29. Public **changelog** page. It sells the craft and it costs nothing.
30. SEO: unique title and description per route, one OG image per route, a sitemap that lists them, and no duplicate H1s.

## 2. avante (engine)
31. **Versioned releases** (`0.4.0` and so on) with a CHANGELOG, and every consumer pinned in `avante.manifest.json`. The drift gate already exists - make it fail CI, not just report.
32. **Benchmarks with numbers in the repo** (criterion per kernel: noise, sector load, physics step, EDL compile). A number checked in is the only way to see a regression.
33. **A determinism test:** the same seed must give the same bytes in native and wasm. Run it in CI.
34. **A size budget:** the wasm is about 87 kB now. Fail the build if it grows more than 5% without a note.
35. **Docs from types:** generate the API reference from the TypeScript SDK, and keep one tiny runnable demo per package.
36. Delete what is not used. An engine with dead modules is an engine nobody can learn.

## 3. clipfarm (the one with a market)
37. **Measure the pipeline:** time to first cut, and render time per minute of output. Put both on screen.
38. **`StyleProfile` as documented JSON** with three example presets, so a user can copy one and edit it.
39. **EDL diff and undo.** A plan you cannot see the changes to cannot be trusted.
40. **Loudness normalisation** to about -14 LUFS on export, plus bitrate and fps controls.
41. **Batch queue** with progress, cancel, and a clear failure line per job.
42. **A five-second demo** on the site: a long clip in, three shorts out, before and after.
43. Keyboard shortcuts that match editors: `J/K/L`, `I/O`, `Space`, `Cmd/Ctrl+E`. Already asked for - check they exist and work.

## 4. avanteesports
44. **Lock one colourway.** The two-tone experiment is interesting but a brand is a decision, not a toggle left open. Pick one, keep the others as a setting.
45. **A real logo file.** The modular `<AvanteLogo />` is good; ship an SVG favicon and an avatar version for socials.
46. **Check the terms on `chiro.gg`.** If the API is not meant for public use, cache it server side with a short TTL and say where the data comes from.
47. **Roster, schedule and results with real data.** An esports site without a schedule is a poster.
48. **A sponsorship/contact form.** Teams need inbound mail.
49. **Images at native resolution with correct `srcset` and fixed aspect boxes**, so nothing shifts while loading.

## 5. What to report
- Per item: done, or one line why not.
- The gates you added, and what each one catches.
- Captures at 390 and 1440 for anything visual.
- Commit hashes, per repo, and what each deploy is serving.
- The three things you think matter most that are still not done.
