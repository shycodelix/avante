# undefined (R-750)

## Verdict

Absorbed the whole `sindresorhus/to-fast-properties` MIT repository at tag `v4.0.0`,
branch `main`, commit
`bec19f4a16261c906a2bc1e87bb8ce64cf77d381`, into `vendor/to-fast-properties`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `709d7ac04000a8f8efaabd46f5f43697bbd2d750281fda3fa23ddd8a03705883`,
  MIT, copyright MIT License Copyright (c) Petka Antonov, Benjamin Gruenbaum, John-David Dalton and Sindre Sorhus;
- package name `to-fast-properties`, version `4.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  6117 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/to-fast-properties.js` is the separate browser-safe
ESM adapter. It exports default and named `toFastProperties` and provenance metadata from `vendor/to-fast-properties/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it converts an object to V8 fast properties and returns an object with the same own properties.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a V8 fast-properties helper for config and report objects.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `to-fast-properties`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Fast-properties invariants:** the helper returns an object with the same own enumerable keys, values and prototype as the input for plain objects, null-prototype objects and arrays, returns an empty null-prototype object for `null` and `undefined`, keeps property order, and does not lose properties. Proved by fixed fixtures and 400 seeded plain object, null-prototype object, array, property-key and nullish cases against raw vendor and an explicit shallow-copy model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/to-fast-properties`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks V8 fast properties from a temporary directory outside
   the repository under Node. Proved by the embedded test.
