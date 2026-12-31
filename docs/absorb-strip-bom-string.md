# undefined (R-759)

## Verdict

Absorbed the whole `jonschlinkert/strip-bom-string` MIT repository at tag `1.0.0`,
branch `master`, commit
`c67b05e878ba2e0c586eb428cb470372ad001a80`, into `vendor/strip-bom-string`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `aab63d733edfbb74393d94d75ece4ca89577d9f4a852a4cb18fb25cc8e254209`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2015, 2017, Jon Schlinkert;
- package name `strip-bom-string`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  11233 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/strip-bom-string.js` is the separate browser-safe
ESM adapter. It exports default and named `stripBomString` and provenance metadata from `vendor/strip-bom-string/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it removes one leading byte-order mark from a string and returns non-string values unchanged.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a byte-order-mark removal helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `strip-bom-string`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **BOM-strip invariants:** the helper removes only one leading U+FEFF character from a string, removes at most one BOM when several are present, returns ordinary and empty strings unchanged, and returns non-string values such as numbers, `null`, `undefined` and objects unchanged with the same reference. Proved by fixed fixtures and 400 seeded string, non-string, single-BOM and double-BOM inputs against raw vendor and an explicit one-BOM removal model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/strip-bom-string`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks byte-order-mark removal from a temporary directory outside
   the repository under Node. Proved by the embedded test.
