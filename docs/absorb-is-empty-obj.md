# undefined (R-760)

## Verdict

Absorbed the whole `IonicaBizau/is-empty-obj` MIT repository at tag `1.0.15`,
branch `master`, commit
`ec6319fdb2f1d623a0b8ab09e9ad219c4c5cdcd3`, into `vendor/is-empty-obj`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2016-26 Ionică Bizău <bizauionica@gmail.com> (https://ionicabizau.net);
- package name `is-empty-obj`, version `1.0.15`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 10 files; with provenance the vendor tree has 11 files,
  9972 bytes;
- all 4 published files (`LICENSE`, `README.md`, `lib/index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-empty-obj.js` is the separate browser-safe
ESM adapter. It exports default and named `isEmptyObj` and provenance metadata from `vendor/is-empty-obj/lib/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns `true` when an input has no enumerable own keys and `false` when it has at least one.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an empty-object check for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-empty-obj`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Empty-object invariants:** the helper returns `true` for empty objects, empty arrays, sparse-hole arrays, empty strings, nullish values, dates and objects with only non-enumerable or inherited keys, returns `false` for objects with own enumerable keys, non-empty arrays and non-empty strings, and throws `TypeError` for a null-prototype object with an own key because the vendor calls its `hasOwnProperty` method. Proved by fixed fixtures and 400 seeded object, array, string, inherited, non-enumerable and nullish cases against raw vendor and an explicit enumerable-own-key model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-empty-obj`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks empty-object checks from a temporary directory outside
   the repository under Node. Proved by the embedded test.
