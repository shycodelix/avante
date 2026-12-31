# Absorb MIT toidentifier for deterministic identifier conversion in config and report inputs (R-727)

## Verdict

Absorbed the whole `component/toidentifier` MIT repository at tag `v1.0.1`,
branch `master`, commit
`a885785de8dc9eb3f5dba0c38de034ffdb68223f`, into `vendor/toidentifier`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `a832d679750e49ab433626ab196350b89964b60eb0d3edd3341887c7d5f4c128`,
  MIT, copyright Douglas Christopher Wilson;
- package name `toidentifier`, version `1.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are dev lint and test scripts only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  13398 bytes;
- all 5 published files (`HISTORY.md`, `LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/toidentifier.js` is the separate browser-safe
ESM adapter. It exports default and named `toIdentifier` and provenance
metadata from `vendor/toidentifier/index.js`. The vendor source is pure
CommonJS JavaScript with no Node API; it converts a string to an identifier.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an identifier converter.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `toidentifier`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev lint and test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `toIdentifier` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Identifier conversion invariants:** split on spaces, uppercase the
   first character of each token, join, then remove characters outside
   `_0-9A-Za-z`; output is a string with no spaces, matches the explicit
   model, is repeatable for the same input, and input strings are unchanged.
   A second pass is not always identical when a leading invalid character
   hid a lowercase letter; the test checks the second pass against the
   explicit model. Proved by fixed fixtures and 400 seeded strings against
   raw vendor and the explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/toidentifier`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks identifiers from a temporary directory outside
   the repository under Node. Proved by the embedded test.
