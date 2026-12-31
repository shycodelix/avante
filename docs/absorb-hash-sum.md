# undefined (R-745)

## Verdict

Absorbed the whole `bevacqua/hash-sum` MIT repository at tag `v2.0.0`,
branch `master`, commit
`6b528bacaa7e1c9031cd649c718f4106a17e827d`, into `vendor/hash-sum`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `8e07dd904e9341d592acf2a11b34ee64ef559773bc77e89a51f509eae654a6cc`,
  MIT, copyright The MIT License (MIT) Copyright © 2014 Nicolas Bevacqua;
- package name `hash-sum`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  20615 bytes;
- all 9 published files (`.editorconfig`, `.jshintignore`, `.jshintrc`, `changelog.markdown`, `hash-sum.js`, `license`, `package.json`, `readme.md`, `test.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/hash-sum.js` is the separate browser-safe
ESM adapter. It exports default and named `hashSum` and provenance metadata from `vendor/hash-sum/hash-sum.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns an eight-character hexadecimal hash for strings, primitives, arrays, objects and circular values.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic value hash helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `hash-sum`, no `.git` travelled, and all 9 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Hash-sum invariants:** the helper always returns an eight-character lowercase hexadecimal string, gives equal hashes for objects with the same keys in a different order, handles strings, numbers, booleans, `null`, `undefined`, arrays and nested objects, replaces circular references with a stable marker, and matches raw vendor and an explicit hash-fold model. Proved by fixed fixtures and 400 seeded values against raw vendor and the explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/hash-sum`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks value hashing from a temporary directory outside
   the repository under Node. Proved by the embedded test.
