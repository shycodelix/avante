# Absorb MIT is-error for deterministic error object checks in config and report inputs (R-701)

## Verdict

Absorbed the whole `mk-pmb/is-error-js` MIT repository at commit
`eb9f8288a8917f84227488e6057b69b254e13dff`, branch `master`, published
version `2.2.2` (no tag at pin), into `vendor/is-error`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `aa0723af232be8bf3b2f937f788909c1596d3ac613c4b3ce9403bbc00034e518`,
  MIT, copyright 2015 is-error;
- package name `is-error`, version `2.2.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are dev test, jshint and coverage only;
- whole repository has 8 files; with provenance the vendor tree has 10
  files, 8650 bytes;
- all 7 published files (`.jshintrc`, `.travis.yml`, `LICENSE`, `README.md`,
  `index.js`, `package.json`, `test/index.js`) match the pinned repository
  hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-error.js` is the separate browser-safe
ESM adapter. It exports default and named `isError` and provenance metadata
from `vendor/is-error/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API. Browser safety is source-level plus Node
import. **No browser run was made**, and no browser build was made. Proved by
Node import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an error object check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-error`, no `.git` travelled, and all 7 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test, jshint and coverage scripts.
   Proved by the upstream-pin test.
3. **Adapter parity:** `isError` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Error invariants:** `Error`, `TypeError`, `RangeError`, subclasses and
   objects with an error prototype chain return `true`; `null`, `undefined`,
   strings, numbers, functions, arrays and plain objects return `false`;
   objects whose toString tag is `Error` return `true` through the vendor
   fallback; result is boolean and repeatable; inputs are not mutated.
   Proved by fixed fixtures and 400 seeded parity inputs against raw vendor
   and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-error`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks errors from a temporary directory outside the
   repository under Node. Proved by the embedded test.
