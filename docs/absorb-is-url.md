# Absorb MIT is-url for deterministic URL checks in config and report inputs (R-699)

## Verdict

Absorbed the whole `segmentio/is-url` MIT repository at tag `v1.2.4`, branch
`master`, commit
`d20482833e861b9a0c5bb3712dfe232efa75c87c`, into `vendor/is-url`.
No speed target applies to this row.

At pin time:

- `LICENSE-MIT` sha256
  `80957b522b0ea4ce24290953d74d818220c804d1f42cad02b8d7da1c12ce1fc1`,
  MIT, copyright 2013 Segment.io, Inc.;
- package name `is-url`, version `1.2.4`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 8 files; with provenance the vendor tree has 9 files,
  7261 bytes;
- all 7 published files (`.travis.yml`, `History.md`, `LICENSE-MIT`,
  `Readme.md`, `index.js`, `package.json`, `test/index.js`) match the pinned
  repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-url.js` is the separate browser-safe ESM
adapter. It exports default and named `isUrl` and provenance metadata from
`vendor/is-url/index.js`. The vendor source is pure CommonJS JavaScript with
no Node API. Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a loose URL check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-url`, no `.git` travelled, and all 7 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isUrl` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **URL invariants:** strings with a protocol-and-domain shape and either a
   localhost host or a dotted host with at least two characters after the
   dot return `true`; missing protocol, missing host, bare host names,
   whitespace inside the authority, and non-string values return `false`;
   result is boolean and repeatable; inputs are not mutated. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor and an explicit
   predicate.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-url`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks URLs from a temporary directory outside the
   repository under Node. Proved by the embedded test.
