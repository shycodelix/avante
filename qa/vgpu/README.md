# R-485 vgpu 0.7.1 optional QA shader check

This folder is an **optional, isolated, QA-only** check. It is not a production
renderer, not a second shader runtime, and it is not a dependency of Shy, Kanda
or Esports. It does not touch the Three.js WebGLRenderer, the existing motion,
or `clipfarm`.

## Source verified before use

- Repo: https://github.com/vercel-labs/vgpu release `v0.7.1`
- Commit: `3b54f8d4a5cb1add78965861cb3656b096077b2c` (tag `v0.7.1` -> same SHA)
- Root `LICENSE`: Git blob `23f6a8fb86e7f7a245195757758999c460f53dda`, MIT, Copyright (c) 2025 Vercel, Inc.
- `packages/vgpu-api/package.json`: Git blob `59334d676abc809cee61e24c95ee709c48ce9d15`, name `vgpu`, version `0.7.1`, licence MIT.
- Bundled CLI docs were read from that commit's `docs/`. No registry search ran.
  No MCP server was installed or configured. No downloaded example was executed.

## Package audit (npm tarballs, exact pinned versions)

Install only with `npm ci --ignore-scripts`. No lifecycle script runs.

| Package | Version | Licence | Install script | Integrity (sha512, package-lock) |
| --- | --- | --- | --- | --- |
| vgpu | 0.7.1 | MIT | none | `sha512-nVP/R+yUupLwEE2tFT0p9ER5BwCiUtApxwYxf4j09NOXCOTWtIBJb8MeROllvqyX1AreOmncwVfYnUQKog9zgA==` |
| @vgpu/adapter-node | 0.7.1 | MIT | **postinstall** `node -e "import('./dist/postinstall.js')..."` (best-effort Dawn download, 750 ms timeout) — **never run** | `sha512-t933oqkTyw3jR9H521h3x+e2DjObCtCU+wRVD5DLME4JgqiCUvCV2DoW4Kz57w2L02xJ6qUjbBn8jJ2+0VjI+Q==` |
| @vgpu/adapter-mock | 0.7.1 | MIT | none | `sha512-A9SXOp6Yvs98g+4eZSmazYBrG7RjAd+p7mMdLL1bwS9BqK2USEYOTf4+KeULqtnA7yy+phwLpqm5+ZnoAGHf5Q==` |
| @vgpu/core | 0.7.1 | MIT | none | `sha512-FFPhypnljvrUXehC+qD9TeXEFy1RhpMR4BZgA8rSp+Zf5vjdgYiseEwW9kXkxScKsXOwxRZhX0p3B03qHZ+iTg==` |
| @vgpu/wgsl | 0.7.1 | MIT | none | `sha512-s9DHJiMWfltMGj9zlLIcBXAJBOW96Wh+6hEjLwHQtlJKljKnhVCaup1STI0M/pzj3+bAQH5LWKKLCVWc+Ey4IQ==` |
| @vgpu/wgsl-std | 0.7.1 | MIT | none | `sha512-W9aoVpXEKNlkg30IOaWxDCLweTWbIrVpyb5mgdGDaDZU3em21d0cs8MZ0r3V040fXXid7I0OpDpjzcjd/bdNJg==` |
| @modelcontextprotocol/server | 2.0.0 | MIT | none | `sha512-YhHWdHfpFMQfd0prsEnxKeS3Q...` (full in package-lock.json) |
| @modelcontextprotocol/core | 2.0.0 | MIT | none | full in package-lock.json |
| webgpu | 0.4.0 | MIT | **postinstall** `node build/postinstall.js` (macOS xattr only) — **never run** | `sha512-F5pimn3Aoi0zWjuRdiVs5TnrUwSzD2lESBohsIUsqyitWkGRQlXU2fhV6ycXlQTa1bvAf3sjqiUpBEpmSQ5ptA==` |
| @webgpu/types | 0.1.74 | BSD-3-Clause | none | full in package-lock.json |
| debug | 4.4.3 | MIT | none | full in package-lock.json |
| ms | 2.1.3 | MIT | none | full in package-lock.json |
| pixelmatch | 7.2.0 | ISC | none | full in package-lock.json |
| pngjs | 7.0.0 | MIT | none | full in package-lock.json |
| wgpu-matrix | 3.4.3 | MIT | none | full in package-lock.json |
| zod | 4.6.7 | MIT | none | full in package-lock.json |

Only the two install scripts above exist in the 16-package tree; both are
skipped with `--ignore-scripts`. The optional `three` peer is left unmet on
purpose. No global MCP server is installed; only the bundled local CLI is used
for `check`.

## Native binaries (fetched once, SHA-256 verified against source)

- Dawn x64 prebuild comes from the pinned npm tarball `webgpu@0.4.0`:
  `node_modules/webgpu/dist/linux-x64.dawn.node`, sha256
  `fbfe599055b469963e4c9bfc900a702843db962dcaba0799b3c81ae33fa43db1`.
- Portable CPU renderer (Mesa lavapipe `25.0.7-vgpu.1`) asset
  `mesa-lavapipe-25.0.7-linux-x64.tar.gz` from release
  `lavapipe-v25.0.7-vgpu.1`, sha256
  `8c97d7b8b9ac1598dbedf30f23cdf37eb6ae5f2b062e38b7d8bb7d84549a5b82`
  (matches `softwareRendererExpectedHashes.x64` in pinned source).
  Extracted cache members must match `lvp_icd.json`
  `b54fe7421c8994a63aeecc16a80f6718e523b6c138fa7e5893bf3cb43923da1c`
  and `libvulkan_lvp.so`
  `2c05c5bfa119b81a68b84c34ae8249d0ee1fc07606f5c40226309aef889b6126`.
- Host needs a Vulkan loader and `libdrm.so.2` (`libvulkan1` and `libdrm2` on
  Ubuntu). On this VM they were not installed, so the Ubuntu 24.04 `amd64`
  debs were downloaded from official Ubuntu mirrors and extracted locally
  (`LD_LIBRARY_PATH` only; no system change). The loader is Apache-2.0.
- `@vgpu/adapter-node`'s Linux portable prebuild asset in its installer is
  arm64-only; on x64 it uses the stock `webgpu@0.4.0` Dawn prebuild.

## What ran

From this folder, with `qa/vgpu/node_modules` installed by `npm ci --ignore-scripts`:

```sh
LD_LIBRARY_PATH=/path/to/libvulkan-lib/usr/lib/x86_64-linux-gnu node run.mjs --report report.json
```

Measured on 2026-12-25 (UTC):

- Backend: Dawn via `webgpu@0.4.0`, adapter `llvmpipe: Mesa 25.0.7 (LLVM 19.1.7) 0.0.1` (CPU software renderer).
- Node v24.22.1, vgpu 0.7.1, target 16x16 `rgba8unorm`, tolerance max 3 per 8-bit RGBA channel.
- Repaired `dusk-fog.wgsl` **ACCEPTED** (0/6 mismatches). Actual pixels:
  - (2,1) `[25,33,90,255]`
  - (9,1) `[33,33,90,255]`
  - (13,4) `[107,82,132,255]`
  - (12,7) `[197,107,115,255]`
  - (10,10) `[239,165,99,255]`
  - (14,14) `[156,148,156,255]`
- Fail-before `dusk-fog-inverted.wgsl` **REJECTED** (6/6 mismatches, maxDelta 131/123/123/8/140/123). This is the fail-before case; the repaired gradient is the pass-after case.
- `vgpu check --require-validation shaders/dusk-fog.wgsl` exit 0, `{"mode":"require","attempted":true,"ok":true}`.
- `vgpu check --require-validation shaders/invalid.wgsl` exit 1, `{"mode":"require","attempted":true,"ok":false}`, `VGPU-WGSL-NAGA-UNKNOWN` unresolved value `missingSymbol`.
- Mock (`vgpu/mock`) lifecycle: init/target/effect/draw, then effect.dispose, target.destroy, gpu.dispose; zero-size target rejected `VGPU-TARGET-SIZE-REQUIRED`; raw unprepared WGSL rejected; use after dispose rejected `VGPU-GPU-DISPOSED`. The mock **never proves pixels**.

The full machine-readable result is in `report.json`. Every target, effect and
GPU context was disposed in a `finally` block.

## Limits

- This proves the vgpu pipeline, our six golden pixels, tolerance, fail-before
  rejection, CLI device validation and mock lifecycle **on this CPU software
  backend**. It does not prove physical-GPU timing, game visuals, or Shy/Kanda
  rendering. Existing Shy 390/1440 browser captures remain the consumer visual
  authority.
- No speed target and no performance claim. No CLI `doctor` or upstream
  `snapshot` is used as project evidence.
- The Windows/macOS Dawn prebuilds in the `webgpu` tarball were not executed.
- The local Vulkan loader was extracted from Ubuntu debs in `/tmp`; this VM
  change is not part of the repo and does not persist.

## Run prerequisites

1. Node 22+ and Linux x64 with glibc, `libvulkan1`, `libdrm2`.
2. `npm ci --ignore-scripts` in this folder.
3. Cached portable renderer at
   `~/.cache/vgpu/software-renderer/25.0.7-vgpu.1/linux-x64/` with the pinned
   archive, `lvp_icd.json` and `libvulkan_lvp.so` hashes above, or a compatible
   system Vulkan CPU driver.
