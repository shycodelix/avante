# Absorb MIT is-function for deterministic function checks in config and report inputs (R-697)

## Verdict

Absorbed the whole `grncdr/js-is-function` MIT repository at tag `v1.0.2`,
branch `master`, commit
`72a86b3665a840f2f7d74649bd60bf6089ec27dd`, into `vendor/is-function`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `40dc1513bf914b81299cbd8997f70439a1a3286548c6a2684dcf6140ff4e9d00`,
  MIT, copyright 2013 Stephen Sugden;
- package name `is-function`, version `1.0.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 5 files; with provenance the vendor tree has 6 files,
  4960 bytes;
- all 5 published files (`LICENSE`, `README.md`, `index.js`, `package.json`,
  `test.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-function.js` is the separate browser-safe
ESM adapter. It exports default and named `isFunction` and provenance
metadata from `vendor/is-function/index.js`. The vendor source is pure
CommonJS JavaScript with no Node API. Browser safety is source-level plus
Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a function check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-function`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isFunction` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Function invariants:** ordinary, arrow, async, generator, class and
   built-in functions return `true`; null, booleans, numbers, strings,
   arrays, plain objects, symbols and regular expressions return `false`;
   the legacy browser fallback accepts listed window functions only when
   `window` exists; result is boolean and repeatable; inputs are not
   mutated. Proved by fixed fixtures, a temporary synthetic `window` test
   that restores the global, and 400 seeded parity inputs against raw vendor
   and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-function`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
