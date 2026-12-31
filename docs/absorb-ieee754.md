# Absorb BSD-3-Clause ieee754 for deterministic floating-point buffer codecs in config and report inputs (R-734)

## Verdict

Absorbed the whole `feross/ieee754` BSD-3-Clause repository at tag `v1.2.1`,
branch `master`, commit
`b60d148be9cad718f9ff007c211c2427cdc180a4`, into `vendor/ieee754`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `18d45466ba3253deae04667e267a91ea8de8548f18c1125264d1c9db28194cc1`,
  BSD-3-Clause, copyright Copyright 2008 Fair Oaks Labs, Inc. Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:;
- package name `ieee754`, version `1.2.1`, `license: BSD-3-Clause`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test and browser test scripts only;
- whole repository has 10 files; with provenance the vendor tree has 11 files,
  9245 bytes;
- all 5 published files (`LICENSE`, `README.md`, `index.d.ts`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; BSD-3-Clause was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/ieee754.js` is the separate browser-safe
ESM adapter. It exports default, `ieee754`, `read` and `write` and provenance metadata from `vendor/ieee754/index.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it reads and writes IEEE 754 floating-point values in byte buffers.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a floating-point buffer codec.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the BSD-3-Clause licence hash matches, provenance and notices
   name `ieee754`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** BSD-3-Clause, zero runtime deps, zero peers/optional,
   no install or prepare hook, test and browser test scripts only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `ieee754` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **IEEE 754 codec invariants:** `write` then `read` round-trips finite float32 and float64 values in both little-endian and big-endian byte order, preserves `Infinity` and `-Infinity`, gives `NaN` for NaN bytes, and matches the bytes and decoded value from an explicit `DataView` model. Proved by fixed fixtures and 400 seeded codec cases against raw vendor and an explicit `DataView` model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/ieee754`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks floating-point codec handling from a temporary directory outside
   the repository under Node. Proved by the embedded test.
