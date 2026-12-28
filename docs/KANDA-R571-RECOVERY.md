# Kanda release recovery · R-571

Codex claimed the recovery at `14f738a0b1e8c0d05ae05ed1bcf9af329e75c309` from Engine `b8ee32952996d9181c519d01f3ab30c2550b4670`. The claim changed ROADMAP_LEDGER.md (+1), docs/WORK-TRACKER.md (+5) and docs/roadmap.md (+6/−1). R-477 art direction and the R-465 release row retain their existing owners. No private-edit worker, provider, production pin or gameplay change.

## Engine CI dependencies

* [#146](https://github.com/shycodelix/avante/pull/146) `de004d79acd4489107e00209297d45f4963e41ed` → `a9fc1efca11f0834ab7b542288eebca84013403f`. The shallow SIMD property build failed with E0463 on [base](https://github.com/shycodelix/avante/actions/runs/52158668028/job/161286192727) and [claim](https://github.com/shycodelix/avante/actions/runs/52163873926/job/161302864680). Install the wasm32 target in .github/workflows/ci.yml (+2). [Head](https://github.com/shycodelix/avante/actions/runs/52165624002), [companion](https://github.com/shycodelix/avante/actions/runs/52165624012) and [integrated shallow build](https://github.com/shycodelix/avante/actions/runs/52166316934/job/161310740448) passed.
* [#147](https://github.com/shycodelix/avante/pull/147) `fb969055abcb7c11dd247263386c6eff9f12c68a` → `ce54d2b00c756c416368a92e08484bfcf30edad3`. In the other [integrated run](https://github.com/shycodelix/avante/actions/runs/52166316944) the runner's installed CLI shadowed a fixture. Isolate only the child's HOME in scripts/test-build-pin.mjs (+3/−1). Preserve the wasm-bindgen version and both negative controls. [Head](https://github.com/shycodelix/avante/actions/runs/52167651030), [companion](https://github.com/shycodelix/avante/actions/runs/52167650983), [integrated](https://github.com/shycodelix/avante/actions/runs/52168256656) and [companion](https://github.com/shycodelix/avante/actions/runs/52168256663) passed.

## Shy release chain

1. [#111](https://github.com/shycodelix/shycodelix-site/pull/111) `8ccf143cb48e8718c90f48d078a1bfcc9984fc95` → `5a620437232a030cf2c41bc50b584d848903a0a6`. [Baseline](https://github.com/shycodelix/shycodelix-site/actions/runs/52147421245/job/161260777280) failed R-165 tests 404 and 407. [Head](https://github.com/shycodelix/shycodelix-site/actions/runs/52164268247) passed, including 32 avatar captures. Preview dpl_Ef1FyGQjYBGV6hpuCRUDxJs8kxrq and production dpl_AREN3L8qsy6BttD4vvJ4EDGwk8pZ were READY. The integrated touch check failed, described below.
2. [#112](https://github.com/shycodelix/shycodelix-site/pull/112) `a09fff484dba728812d58515f95ca6319c520df2` followed by `c927002eb8490a45ada766d49fed3da5b19f9cd1`. Integrated main `79d65cdbb958fac400f8898698fe1a4a7fbba03b` through `00c2cd5d30375d25781525c31051f51a49751912` before the capture fix `b911e1bdd3ed19347c0cd14aa8fb0dfdf3f10716`. [Preview](https://shycodelix-site-k83svjyop-shy-6a52.vercel.app/penthouse/) READY dpl_2pTqk66uxrWwL9MYmRp3wNWoErN6. Vercel authenticated fetch returned 200 with Kanda titles on /penthouse/, ?avatar=retro and /room/. /avante/build.json and the floor provenance matched the checkout. [Build](https://github.com/shycodelix/shycodelix-site/actions/runs/52222716886/job/161492184509) passed lint, types, 1,076/1,077 tests, 28 licence entries covering 89 assets and export checks across 33 pages. The one skipped OS chrome test passed locally with BASE pointing to the export. [WASM](https://github.com/shycodelix/shycodelix-site/actions/runs/52222712738) passed.

| Shy change | Files and line counts |
| --- | --- |
| #111 +176/−11 | THIRD_PARTY_NOTICES.md +10, lib/licences.generated.js +18, licenses.json +18, scripts/lib/rendered-frames.mjs +54, scripts/skyhouse-portrait.mjs +13/−3, scripts/test-kanda-lounge-floor.mjs +26/−7, scripts/test-skyhouse-portrait.mjs +37/−1 |
| #112 +63/−16 | .github/workflows/ci.yml +5/−4, scripts/kanda-stick-browser.mjs +10/−1, scripts/lib/rendered-frames.mjs +19/−4, scripts/skyhouse-portrait.mjs +9/−2, scripts/test-skyhouse-portrait.mjs +20/−5 |

## Invariants and evidence

* The lounge keeps its separate maps, 1.7 m repeat, footprint, baked vertex falloff, darker wall contact, camera, existing exposure and mobile albedo. The Blender file stays offline. Inventory includes public/assets/kanda/floor/PROVENANCE.md and lounge-oak-{albedo,normal,roughness}.jpg. [Wood Floor](https://polyhaven.com/a/wood_floor) by Dimitrios Savva, Poly Haven, CC0 1.0. Unmodified 1K files of 734,493 + 423,303 + 527,754 = 1,685,550 bytes. SHA-256 checks remain in the floor suite. SDK compatibility and existing lights preserved.
* [Integrated touch red](https://github.com/shycodelix/shycodelix-site/actions/runs/52169518401/job/161322391813) compared the HUD after 48 px at 13.750987° to the full 60 px at 17.188734°. Wait for the full intended turn before the third finger lands. Keep exact equality after its drag. [Pin history red](https://github.com/shycodelix/shycodelix-site/actions/runs/52171292879) treated a shallow boundary as a change. Fetch blob-filtered history and retain the pin checks. [Recheck](https://github.com/shycodelix/shycodelix-site/actions/runs/52171810272) passed these checks but failed the profile capture.
* [#110 red](https://github.com/shycodelix/shycodelix-site/actions/runs/52146807406/job/161249517428) and [#112 red](https://github.com/shycodelix/shycodelix-site/actions/runs/52171810272/job/161329800454) timed out copying the viewport after fonts loaded. On local Chromium 159.0.8154.6 the RAF hold alone timed out at three-quarter. Synchronization alone then missed the 10 s presentation guard. Use CPU page composition with the same ANGLE SwiftShader WebGL renderer, read one pixel inside the game draw and allow two native callbacks with game ticks held. The readback regression failed before (no reads) and passed after, including cancellation, lost context and readback error cleanup. The 30 s page capture and 10 s preparation deadlines stay in place.
* Local node --test passed 26/26 portrait and lounge tests plus 47/47 across first-street, room03, room-step, room-corner, kanda-input-ownership, kanda-stick, kanda-seeds, skyhouse-pc and skyhouse-props. The existing shoulder, scalp, collar, gait and rig tests were retained. No geometry or input tuning.

## Local software browser measurements

No speed target. Chromium 159.0.8154.6, ANGLE SwiftShader, DPR 1. Desktop 1440×900 (1440×780 buffer), emulated touch 390×844 (390×740 buffer). Eight warm-ups then 20 consecutive intervals in each stationary camera at x 0.7, z 6.35, yaw 0. Readback and screenshots outside the sample. Every sample reported 25 image/model requests and zero HUD mismatches. The compositor changed and CPU contention varied. These results diagnose the harness and cannot establish game speed or physical-phone FPS.

| Width and avatar | Camera | Old p50/p95 ms | New p50/p95 ms | Draws | Triangles |
| --- | --- | --- | --- | ---: | ---: |
| 1440 original | chase | 767.2/1390.6 | 812.2/918.8 | 93 | 129753 |
| 1440 original | portrait | 551.8/948.1 | 782.5/1026.1 | 25 | 153581 |
| 1440 retro | chase | stopped | 804.3/1045.2 | 93 | 127689 |
| 1440 retro | portrait | stopped | 528.7/615.3 | 25 | 87809 |
| 390 original | chase | stopped | 280.1/299.5 | 65 | 104497 |
| 390 original | portrait | stopped | 428.0/464.4 | 24 | 153721 |
| 390 retro | chase | stopped | 278.3/314.6 | 65 | 102433 |
| 390 retro | portrait | stopped | 313.0/445.2 | 24 | 87949 |

Before, two desktop captures took 24,101 and 27,205 ms end to end. The third timed out. After, 32/32 viewport captures completed in 1,324–7,812 ms each, including 81–498 ms for the copy. Body, front, three-quarter, profile, rear three-quarter, rear, walk and run were captured for both styles at both widths. Live movement is input-driven, so gait frames vary.

## Independent browser checks

* Built separate exports from main 79d65cd and candidate b911e1b. The product trees match. With Playwright's clock paused at 2026-12-27T10:01:00Z and a harness-only random seed of 571, advanced 80 ms per animation callback. Captured chase at frame 16 (+1280 ms, HUD step 73), then pressed V twice and captured portrait at frame 24 (+1920 ms, HUD step 111). All eight before/after pairs agreed on engine pose, loaded state, clock, HUD steps, geometry counts, DPR and buffer. Seven pairs matched pixel for pixel. Original 390 portrait had 27 pixels differing by ≤2/255 near the HUD control (x 289–382, y 702–745). These controlled frames are separate from performance samples.
* On 390×844 touch emulation, the guide rendered “남쪽, 35미터 · South side, 35 m on foot” with four Hangul glyphs from the system Noto Sans CJK fallback. The closed hill park sign was visible. Street measured 4 draws and 22,252 triangles. Three full trips plus early exits in one page restored the foyer at x −6.4, z 5.010000610351563, yaw 0. Focus and the zone, pose, held, meal, hot, espresso and inspect attributes matched. One canvas remained and the street dialog detached. After GC, each visit reported 3 documents, 271 nodes and 402 listeners. JS heap used 14,417,612 / 14,880,692 / 14,944,804 bytes. Three visits cannot rule out a slow leak.
* Room 03 input probe used the real desk, seat and Studio PC. Snake's green head moved (10,10) → (10,9) after ArrowUp and (9,10) → (11,9) across a touch swipe, proving a change of row. Space paused on desktop. On emulated touch an immediate tap after the swipe reached Pause with pointerdown/up and touchstart/end but no click. A distinct tap 400 ms later produced a click and the paused overlay. Both full exit sequences preserved the desk position and focus. The same rapid-tap miss reproduced on clean main 79d65cd. It remains outside the capture fix. No physical-phone result.

## Release gates

[Exact PR CI](https://github.com/shycodelix/shycodelix-site/actions/runs/52222716886) passed. [Workbench job](https://github.com/shycodelix/shycodelix-site/actions/runs/52222716886/job/161493467797) completed 32/32 [captures](https://github.com/shycodelix/shycodelix-site/actions/runs/52222716886/artifacts/18024931474), 1,734–9,797 ms end to end with a maximum 318 ms viewport copy. There is limited preparation headroom on a slow runner. Every one of eight pacing samples had zero HUD mismatches. Three desktop Room 03 evenings each settled at 87 geometries and 28 textures. Three map evenings and one each in portrait and landscape passed. Touch ownership, corners, fallback, private streaming, escape and focus, and the complete lift/guide/street/return route passed. The scheduled/manual drift and benchmark jobs did not apply.

Normal squash of #112 landed as `5dd220dc2f07b363c6523b533b5aa3424c307abb` with zero tree difference from the tested head.

Production dpl_45pNBuEwXrwgSkFH44WVNzmUL1Nb was READY and aliased to https://shycodelix.vercel.app at the exact squash. Both avatar URLs and /room/ returned 200 with Kanda titles. The Engine manifest and floor provenance matched the checkout. The automatic Home measurement commit `fa022294c9d53780b806de89eff3a03926b310ac` (READY dpl_2iAKj1dPLAh6jfXFL8A2n2b6bbvJ) then changed only qa/home-1440.png, qa/home-390.png and refs/shy-measured.json. Game sources and assets match exactly.

The public alias passed mobile lift, guide, street and exact return (x −6.7600000381469725, z 4.930000305175781, yaw 0), Room 03 portrait and desktop in/sit/play/close/stand/out, and the Studio PC library test (12 games, Snake pause, Night Run, no recursive launch). On desktop the Snake head turned from (11,10) to (11,9). The additional production swipe followed by Pause missed a click even with 400 ms between actions. This is a reproducible caveat, not a reliable timing workaround. No fix claimed for that behavior or for the separately owned visual pass.

[Integrated CI](https://github.com/shycodelix/shycodelix-site/actions/runs/52233033837) passed on the exact squash. [Workbench](https://github.com/shycodelix/shycodelix-site/actions/runs/52233033837/job/161526207711) completed another 32 [captures](https://github.com/shycodelix/shycodelix-site/actions/runs/52233033837/artifacts/18028116527) in 1,287–6,638 ms each with a maximum 238 ms viewport copy. No HUD mismatch. Three desktop Room 03 returns settled at 85/26, 86/27 and 86/27 geometries/textures. All four street modes passed. The production alias at fa02229 was rechecked after integrated CI, including both avatar URLs, the room link, manifest and CC0 provenance.

## Engine knowledge

Offline `node scripts/ava-ask.mjs search "<query>" --json --fresh` retrieved k-0046 for the capture queue issue and k-0047 for the floor material check. The SDK lesson index kept identical top-three sources for three unrelated control queries. Tracker and verified lesson suites passed 29/29. Run `node scripts/check-tracker.mjs` to validate the shared closeout.

Engine evidence change +88/−6 across ROADMAP_LEDGER.md +1/−1, docs/WORK-TRACKER.md +2/−2, docs/roadmap.md +3/−3, knowledge/LESSONS.md +16 and docs/KANDA-R571-RECOVERY.md +66.
