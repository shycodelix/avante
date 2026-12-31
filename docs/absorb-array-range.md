# Absorb MIT array-range 1.0.1 for integer ranges (R-762)

## Verdict

Absorbed the whole `mattdesl/array-range` MIT repository at tag `v1.0.1`,
branch `master`, commit
`d8b6fbdfc29caf846be02229325dfb4967f1dcd6`, into `vendor/array-range`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014 Matt DesLauriers;
- package name `array-range`, version `1.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 7 files; with provenance the vendor tree has 8 files,
  5135 bytes;
- all 5 published files (`.npmignore`, `LICENSE.md`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-range.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayRange` and provenance metadata from `vendor/array-range/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it builds an array of consecutive integers from start to end.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an integer-range array helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-range`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Integer-range array invariants:** the helper returns consecutive integers from start inclusive to end exclusive after 32-bit integer truncation, uses 0 as start when only end is a number, returns an empty array for no arguments or two non-number arguments, treats omitted arguments as non-numbers, and throws an Error when the truncated end is less than the truncated start. Proved by fixed fixtures and 400 seeded argument lists against raw vendor and an explicit integer-range model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-range`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks integer-range array generation from a temporary directory outside
   the repository under Node. Proved by the embedded test.
