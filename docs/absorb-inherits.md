# Absorb ISC inherits for deterministic prototype inheritance helpers in config and report inputs (R-729)

## Verdict

Absorbed the whole `isaacs/inherits` ISC repository at tag `v2.0.4`,
branch `main`, commit
`9a2c29400c6d491e0b7beefe0c32efa3b462545d`, into `vendor/inherits`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `5ffe28e7ade7d8f10d85d5337a73fd793dac5c462fb9a28fbf8c5046c7fbca3b`,
  ISC, copyright Isaac Z. Schlueter;
- package name `inherits`, version `2.0.4`, `license: ISC`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  127171 bytes;
- all 5 published files (`LICENSE`, `README.md`, `inherits.js`,
  `inherits_browser.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/inherits.js` is the separate browser-safe ESM
adapter. It exports default and named `inherits` and provenance metadata from
`vendor/inherits/inherits_browser.js`. The adapter imports the vendored pure
CommonJS browser path; the included Node entry `inherits.js` uses
`require('util')` and is not imported. Browser safety is source-level plus
Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a prototype inheritance
helper. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `inherits`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install or prepare hook, test script only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `inherits` equals the raw vendor browser export on
   fixed and 400 seeded cases. Proved by fixed and seeded tests.
4. **Inheritance invariants:** when `superCtor` is truthy, `ctor.super_` is
   `superCtor`, `ctor.prototype` inherits from `superCtor.prototype`, and its
   own `constructor` is `ctor` with the expected non-enumerable descriptor;
   instances pass `instanceof` for both constructors and inherit superclass
   methods; when `superCtor` is falsy nothing changes and no error is thrown;
   `superCtor.prototype` is not mutated; the helper returns `undefined`;
   repeated calls on fresh constructors are deterministic. Proved by fixed
   fixtures and 400 seeded constructor pairs against raw vendor and an
   explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/inherits`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS browser
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; the included Node entry is not imported; docs state browser
   safety is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks inheritance from a temporary directory outside the
   repository under Node. Proved by the embedded test.
