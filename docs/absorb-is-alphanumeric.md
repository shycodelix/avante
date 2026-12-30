# Absorb MIT is-alphanumeric for deterministic alphanumeric checks in config and report inputs (R-702)

## Verdict

Absorbed the whole `arthurvr/is-alphanumeric` MIT repository at tag `v1.0.0`,
branch `master`, commit
`9bbcc4a6bfe90f565483f74846cafa48efbd0eec`, into `vendor/is-alphanumeric`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8`,
  MIT, copyright Arthur Verschaeve;
- package name `is-alphanumeric`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 10 files; with provenance the vendor tree has 11
  files, 4379 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-alphanumeric.js` is the separate
browser-safe ESM adapter. It exports default and named `isAlphanumeric` and
provenance metadata from `vendor/is-alphanumeric/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share an alphanumeric check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-alphanumeric`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isAlphanumeric` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Alphanumeric invariants:** ASCII letters, digits, the Latin-1 range
   `\xDF-\xFF` and the empty string return `true`; spaces, punctuation and
   symbols outside that range return `false`; non-strings throw `TypeError`
   with the vendor message; inputs are not mutated and results are
   repeatable. Proved by fixed fixtures and 400 seeded parity inputs against
   raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-alphanumeric`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks strings from a temporary directory outside the
   repository under Node. Proved by the embedded test.
