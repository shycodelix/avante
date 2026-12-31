# Absorb MIT array-unique for deterministic in-place and copied array deduplication in config and report inputs (R-739)

## Verdict

Absorbed the whole `jonschlinkert/array-unique` MIT repository at tag `0.3.2`,
branch `master`, commit
`5dd2bcce28a0bb1e02d163003a775d6982675012`, into `vendor/array-unique`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014-2016, Jon Schlinkert;
- package name `array-unique`, version `0.3.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 23 files; with provenance the vendor tree has 24 files,
  23931 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-unique.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayUnique` and provenance metadata from `vendor/array-unique/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it removes duplicate array entries in place with strict equality and exposes `immutable` to return a deduplicated copy.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic array deduplication helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-unique`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array deduplication invariants:** the default export removes later duplicates in place using strict equality and returns the same array, `immutable` returns a new deduplicated array and leaves the input unchanged, `NaN` values stay distinct while `0` and `-0` match, and non-array input throws a `TypeError`. Proved by fixed fixtures and 400 seeded arrays against raw vendor and an explicit strict-equality model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-unique`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array deduplication from a temporary directory outside
   the repository under Node. Proved by the embedded test.
