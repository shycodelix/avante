# Absorb MIT uint8array-extras for deterministic byte helpers (R-639)

## Verdict

Absorbed the whole `sindresorhus/uint8array-extras` MIT repository at tag
`v1.6.0`, commit `339e05832ab40e45f505980524f053405276702f`, into
`vendor/uint8array-extras`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `uint8array-extras`, version `1.6.0`, `license: MIT`,
  `type: module`, exports types `./index.d.ts` and default `./index.js`,
  `sideEffects: false`, engines Node `>=18`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `uint8array-extras@1.6.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 13 files; with provenance the
  vendor tree has 14 files, 47315 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/uint8array-extras.js` is the separate
browser-safe ESM adapter. It re-exports all named exports of
`vendor/uint8array-extras/index.js` and exports provenance metadata. The module
is plain ESM with no Node API, so browser safety is proved by source inspection
and Node import. No browser build or browser run was made here.

## Call-site evaluation

Existing modules use their own small Uint8Array type guards and byte loops.
There is no equivalent shared helper to replace, so **0 existing production
call sites were changed**, no code was deleted, and nothing can be safely
halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `uint8array-extras`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** every named export equals the raw vendored export on
   fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Byte, encoding and search invariants:** `toUint8Array` returns a strict
   `Uint8Array` for typed arrays, ArrayBuffer and DataView; `concatUint8Arrays`
   preserves byte order and total length; `areUint8ArraysEqual` is true exactly
   when `compareUint8Arrays` is 0 and comparison is antisymmetric; base64,
   Base64URL and hex round-trip to the same bytes; UTF-8 string round-trips;
   `indexOf` returns the first matching byte offset or -1 (including -1 for an
   empty needle) and `includes` agrees with it; `getUintBE` reads big-endian
   lengths 1 to 6. Proved by fixed cases and 400 seeded parity inputs against
   raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/uint8array-extras`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and runs helpers from a temporary directory outside the
   repository. Proved by the embedded test.
