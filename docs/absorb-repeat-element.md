# undefined (R-752)

## Verdict

Absorbed the whole `jonschlinkert/repeat-element` MIT repository at tag `1.1.4`,
branch `master`, commit
`f2314f3fcf642c7c1c30cdefbd087a1da775e0d7`, into `vendor/repeat-element`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2015-present, Jon Schlinkert.;
- package name `repeat-element`, version `1.1.4`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 51 files; with provenance the vendor tree has 52 files,
  18615 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/repeat-element.js` is the separate browser-safe
ESM adapter. It exports default and named `repeatElement` and provenance metadata from `vendor/repeat-element/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns a new array with the given element repeated the requested number of times.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a repeated-element array helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `repeat-element`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Repeated-element invariants:** the helper returns a new array of the requested length where every entry is the same element reference, returns an empty array for count zero, keeps `undefined` and `null` elements, leaves the element unchanged, and throws `RangeError` for negative or non-integer counts. Proved by fixed fixtures and 400 seeded element and count pairs against raw vendor and an explicit `Array(count).fill(element)` model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/repeat-element`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks repeated array values from a temporary directory outside
   the repository under Node. Proved by the embedded test.
