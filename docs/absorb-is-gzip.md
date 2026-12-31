# Absorb MIT is-gzip for deterministic gzip-header checks in config and report inputs (R-720)

## Verdict

Absorbed the whole `kevva/is-gzip` MIT repository at tag `v2.0.0`,
branch `master`, commit
`13dab7c877787bd5cff9de5482b1736f00df99c6`, into `vendor/is-gzip`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `69dee148a2cc470554dfa7142e830662062394d0fe67cddd379aba90dc60d6b3`,
  MIT, copyright Kevin Mårtensson;
- package name `is-gzip`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  5622 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-gzip.js` is the separate browser-safe
ESM adapter. It exports default and named `isGzip` and provenance metadata
from `vendor/is-gzip/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API; it checks only the first three bytes. Browser
safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a gzip-header check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-gzip`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isGzip` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Gzip-header predicate invariants:** byte sequences starting with
   `1f 8b 08`, as plain arrays or `Uint8Array` views, return `true`; short
   inputs, different bytes, and non-header values return `false`; results
   are boolean and repeatable; inputs are not mutated. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor and an explicit
   tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-gzip`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
