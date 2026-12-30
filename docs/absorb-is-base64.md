# Absorb MIT is-base64 for deterministic base64 checks in config and report inputs (R-708)

## Verdict

Absorbed the whole `miguelmota/is-base64` MIT repository at the pinned
master commit `d50ec27f0eb22b74c7c04c3374713d88b75d778a` (no release tag;
package version 1.1.0), branch `master`, into `vendor/is-base64`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d`,
  MIT, copyright Miguel Mota;
- package name `is-base64`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 13 files; with provenance the vendor tree has 14 files,
  12849 bytes;
- all 11 published files (`.editorconfig`, `.gitattributes`, `.jscsrc`,
  `CHANGELOG.md`, `LICENSE.md`, `README.md`, `bin/is-base64`,
  `example/example.js`, `is-base64.js`, `package.json`, `test/is-base64.js`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-base64.js` is the separate browser-safe
ESM adapter. It exports default and named `isBase64` and provenance
metadata from `vendor/is-base64/is-base64.js`. The vendor main is pure UMD
JavaScript with no Node API. The included CLI entry `bin/is-base64` is not
imported by the adapter. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a base64 check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-base64`, no `.git` travelled, and all 11 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only the dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isBase64` equals the raw vendor export on fixed and
   400 seeded values with option combinations. Proved by fixed and seeded
   tests.
4. **Base64 predicate invariants:** booleans return `false`; default accepts
   empty input and standard padded base64; `allowEmpty: false` rejects empty
   input; `allowMime` and `mimeRequired` control data-URL prefixes;
   `paddingRequired: false` allows unpadded forms; results are boolean and
   repeatable; inputs are not mutated. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-base64`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure UMD main;
   the main uses no `require`, `process`, `Buffer` or `__dirname`; docs state
   browser safety is source-level plus Node import with no browser run.
   Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
