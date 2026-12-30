# Absorb MIT array-find-index for deterministic predicate index lookup in report and config inputs (R-682)

## Verdict

Absorbed the whole `sindresorhus/array-find-index` MIT repository at tag
`v1.0.2`, branch `main`, commit
`983f4c827ad22fa0353182b1ddcbfaecd4412859`, into `vendor/array-find-index`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c`,
  MIT, copyright Sindre Sorhus;
- package name `array-find-index`, version `1.0.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only dev `test`;
- whole repository has 9 files; with provenance the vendor tree has 10
  files, 4065 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-find-index.js` is the separate
browser-safe ESM adapter. It exports default and named `findIndex` and
provenance metadata from `vendor/array-find-index/index.js`. The vendor
source is pure CommonJS JavaScript with no Node API. Browser safety is
source-level plus Node import. **No browser run was made**, and no browser
build was made. Proved by Node import, including from the embedded mirror
outside the repository.

## Call-site evaluation

Existing config and report code uses local `findIndex` calls and does not
share a helper for older array-like inputs. **0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-find-index`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `findIndex` equals the raw vendor export on fixed and
   400 seeded arrays and predicates. Proved by fixed and seeded tests.
4. **Find-index invariants:** return value equals the first matching index
   from an explicit loop, or `-1` when no item matches; result is an integer
   from `-1` to `length - 1`; `this` context is passed through with `call`;
   predicate stops running after the first match; non-function predicates
   throw `TypeError`; sparse array holes are visited as `undefined`; inputs
   are not mutated. Proved by fixed fixtures and 400 seeded parity inputs
   against raw vendor and the explicit loop.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-find-index`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks arrays from a temporary directory outside the
   repository under Node. Proved by the embedded test.
