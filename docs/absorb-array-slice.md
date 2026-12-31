# undefined (R-747)

## Verdict

Absorbed the whole `jonschlinkert/array-slice` MIT repository at tag `1.1.0`,
branch `master`, commit
`984db8fff30ec5f71f3ce308c320cf3e1fd89c41`, into `vendor/array-slice`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014-2017, Jon Schlinkert.;
- package name `array-slice`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  13324 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-slice.js` is the separate browser-safe
ESM adapter. It exports default and named `arraySlice` and provenance metadata from `vendor/array-slice/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it slices an array with clamped integer start and end indexes and negative offsets from the end.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic array slicing helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-slice`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array slice invariants:** the helper clamps positive start and end indexes to the array length, resolves negative indexes from the end with a zero floor, treats missing start and end as zero and length, returns an empty array when start is at or past end, turns sparse entries into explicit `undefined`, leaves the input unchanged, and throws `TypeError` for `null`. Proved by fixed fixtures and 400 seeded arrays and index pairs against raw vendor and an explicit index model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-slice`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array slicing from a temporary directory outside
   the repository under Node. Proved by the embedded test.
