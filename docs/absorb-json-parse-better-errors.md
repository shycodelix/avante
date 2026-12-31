# Absorb MIT json-parse-better-errors for deterministic JSON parsing with context errors in config and report inputs (R-742)

## Verdict

Absorbed the whole `zkat/json-parse-better-errors` MIT repository at tag `v1.0.2`,
branch `latest`, commit
`0f36e75d0add7e247d84a34361c8c01abd6e22c8`, into `vendor/json-parse-better-errors`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `6cf2891dd0e66460f7d2ed83e1e3fe4b4b4c1a8c1f1f96c222a3466ad12ff197`,
  MIT, copyright Copyright 2017 Kat Marchán;
- package name `json-parse-better-errors`, version `1.0.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are prerelease, postrelease, pretest, release, test, update-coc and update-contrib;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  218339 bytes;
- all 5 published files (`CHANGELOG.md`, `LICENSE.md`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/json-parse-better-errors.js` is the separate browser-safe
ESM adapter. It exports default and named `parseJson` and provenance metadata from `vendor/json-parse-better-errors/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it parses JSON with an optional reviver and adds a context snippet to syntax error messages.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic JSON parser with context errors.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `json-parse-better-errors`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, prerelease, postrelease, pretest, release, test, update-coc and update-contrib. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **JSON parsing invariants:** valid JSON text returns the same value as `JSON.parse`, reviver callbacks receive the same keys and values, syntax errors keep the parser type and gain a ` while parsing ` context suffix that matches raw vendor, non-string values that fail parsing throw `TypeError` with `Cannot parse ...`, and non-string valid JSON values pass through. Proved by fixed fixtures and 400 seeded valid, invalid and non-string cases against raw vendor and explicit `JSON.parse` and error-message models.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/json-parse-better-errors`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks JSON parsing with context errors from a temporary directory outside
   the repository under Node. Proved by the embedded test.
