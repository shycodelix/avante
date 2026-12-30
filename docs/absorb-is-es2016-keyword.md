# Absorb MIT is-es2016-keyword for deterministic keyword checks in config and report inputs (R-703)

## Verdict

Absorbed the whole `inikulin/is-es2016-keyword` MIT repository at tag
`v1.0.0`, branch `master`, commit
`576b00a77b5361f993da996091bf1778ff6780b6`, into `vendor/is-es2016-keyword`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `df3485e14d750bbd53e64077802077f1ddf0570c02c31c72470bbe3d63759038`,
  MIT, copyright 2016 Ivan Nikulin;
- package name `is-es2016-keyword`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  4144 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-es2016-keyword.js` is the separate
browser-safe ESM adapter. It exports default and named `isES2016Keyword` and
provenance metadata from `vendor/is-es2016-keyword/index.js`. The vendor
source is pure CommonJS JavaScript with no Node API. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config and report code does not share a keyword check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-es2016-keyword`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isES2016Keyword` equals the raw vendor export on
   fixed and 400 seeded values. Proved by fixed and seeded tests.
4. **Keyword invariants:** the exact lowercase ES2016 keyword set returns
   `true`; identifiers, uppercase variants, whitespace-padded words and the
   empty string return `false`; `RegExp.test` string coercion keeps raw
   vendor results for non-string values (`null` and `true` match `"null"` and
   `"true"`, `undefined` and numbers do not); results are repeatable and
   inputs are not mutated. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-es2016-keyword`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks keywords from a temporary directory outside the
   repository under Node. Proved by the embedded test.
