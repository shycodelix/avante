# Absorb MIT is-object-like for deterministic object-like checks in config and report inputs (R-706)

## Verdict

Absorbed the whole `bendrucker/is-object-like` MIT repository at tag
`v1.0.1`, branch `master`, commit
`b213b92d50044eca24095fb837b76b3f5e720fb5`, into `vendor/is-object-like`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393`,
  MIT, copyright Ben Drucker;
- package name `is-object-like`, version `1.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  3646 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-object-like.js` is the separate
browser-safe ESM adapter. It exports default and named `isObjectLike` and
provenance metadata from `vendor/is-object-like/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share an object-like check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-object-like`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isObjectLike` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Object-like invariants:** non-null objects, arrays, dates, regexps,
   boxed primitives and functions return `true`; `null`, `undefined`,
   strings, numbers, booleans and symbols return `false`; results are boolean
   and repeatable; inputs are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-object-like`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
