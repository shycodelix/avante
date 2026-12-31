# Absorb MIT parse-unit 1.0.1 for number and unit strings (R-764)

## Verdict

Absorbed the whole `mattdesl/parse-unit` MIT repository at tag `v1.0.1`,
branch `master`, commit
`d6e30cd1e8d6c01c6fce70a924789398aa277bfc`, into `vendor/parse-unit`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2014 Matt DesLauriers;
- package name `parse-unit`, version `1.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 7 files; with provenance the vendor tree has 8 files,
  4128 bytes;
- all 5 published files (`.npmignore`, `LICENSE.md`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/parse-unit.js` is the separate browser-safe
ESM adapter. It exports default and named `parseUnit` and provenance metadata from `vendor/parse-unit/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it parses a numeric prefix and unit suffix from a value and can reuse an output array.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a number and unit parser for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `parse-unit`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Number-and-unit parser invariants:** the helper converts the input with `String`, parses the leading decimal number with `parseFloat` semantics, strips the leading numeric-prefix characters and following whitespace from the unit, stops the unit at a line terminator, returns `NaN` when no number exists, and reuses and returns a supplied output array while creating a fresh two-item array when no output is given. Proved by fixed fixtures and 400 seeded string, number, nullish, array, object and output-mode cases against raw vendor and an explicit parser model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/parse-unit`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks number and unit parsing from a temporary directory outside
   the repository under Node. Proved by the embedded test.
