# Absorb MIT array-head 0.1.0 for first array elements (R-769)

## Verdict

Absorbed the whole `wilmoore/array-head.js` MIT repository at tag `v0.1.0`,
branch `master`, commit
`bccbb44f14e0b1874fcbabf81686996d79a23cc0`, into `vendor/array-head`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `fe1d4af1658bd7fdcbd408ba2345f6bd81d127051a53e0efda1bdf8af709a081`,
  MIT, copyright The MIT License (MIT) Copyright (c) Wil Moore III <wil.moore@wilmoore.com>;
- package name `array-head`, version `0.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are cover, dependency-check, dev, fixpack, release-major, release-minor, release-patch, standard and test;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  8594 bytes;
- all 7 published files (`.gitattributes`, `.npmignore`, `changelog.md`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-head.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayHead` and provenance metadata from `vendor/array-head/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns the first indexed value of an object or function with a numeric length and returns undefined otherwise.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a first-element helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-head`, no `.git` travelled, and all 7 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, cover, dependency-check, dev, fixpack, release-major, release-minor, release-patch, standard and test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array-head invariants:** the helper returns element zero for arrays, sparse arrays, String objects, typed arrays, array-like objects and functions that have a numeric `length`; it returns `undefined` for primitives, nullish values, objects without a numeric length, empty arrays and missing index zero. Proved by fixed fixtures and 400 seeded dense, sparse, object, string, function, typed-array, primitive and nullish values against raw vendor and an explicit object-length model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-head`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks first-element access from a temporary directory outside
   the repository under Node. Proved by the embedded test.
