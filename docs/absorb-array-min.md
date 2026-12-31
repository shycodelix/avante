# Absorb MIT array-min 1.1.0 for minimum array values (R-770)

## Verdict

Absorbed the whole `gillstrom/array-min` MIT repository at tag `1.1.0`,
branch `master`, commit
`79771784721d7d91d7f84f7353ecd43613068df3`, into `vendor/array-min`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `8949b2ba58a823c693244638c52760970e0782812df926d94c8a26c7c9016e7b`,
  MIT, copyright The MIT License (MIT) Copyright (c) Andreas Gillström <andreasgillstrom@gmail.com> (github.com/gillstrom);
- package name `array-min`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  3647 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-min.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayMin` and provenance metadata from `vendor/array-min/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns the minimum number in an array, validates non-hole values as numbers and preserves signed zero.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a numeric array minimum helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-min`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array-minimum invariants:** the helper throws `Error` for a non-array, throws `TypeError` when any present value is not a number, skips validation of sparse holes through `map` but returns `NaN` when holes reach `Math.min`, returns `Infinity` for an empty array, returns `NaN` for a `NaN` element, returns negative infinity for negative infinity, and preserves negative zero as the minimum of mixed signed zeros. Proved by fixed fixtures and 400 seeded dense, sparse, NaN, infinity, signed-zero, invalid-value and non-array cases against raw vendor and an explicit validation-and-minimum model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-min`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numeric array minimum from a temporary directory outside
   the repository under Node. Proved by the embedded test.
