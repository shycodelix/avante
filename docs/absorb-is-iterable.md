# Absorb MIT is-iterable for deterministic iterable checks in config and report inputs (R-704)

## Verdict

Absorbed the whole `hemanth/is-iterable` MIT repository at tag `v1.1.2`,
branch `master`, commit
`9b4fdd7ba9d8f94e9d38f058272d4d685fa7251a`, into `vendor/is-iterable`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `a630036221455fa3ec4224a919c00da89fc5442118d36549ed1cc06d1a31b0d1`,
  MIT, copyright Hemanth.HM;
- package name `is-iterable`, version `1.1.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 10 files; with provenance the vendor tree has 11
  files, 5133 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-iterable.js` is the separate browser-safe
ESM adapter. It exports default and named `isIterable` and provenance
metadata from `vendor/is-iterable/index.js`. The vendor source is pure
CommonJS JavaScript with no Node API. Browser safety is source-level plus
Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share an iterable check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-iterable`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isIterable` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Iterable invariants:** strings, arrays, Sets, Maps, typed arrays,
   generator objects and objects with a callable `Symbol.iterator` return
   `true`; plain objects, numbers, booleans, symbols, `null`, `undefined`
   and objects with a non-callable iterator property return `false`; results
   are boolean and repeatable; inputs are not mutated. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor and an explicit
   predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-iterable`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
