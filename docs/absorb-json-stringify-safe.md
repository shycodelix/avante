# undefined (R-744)

## Verdict

Absorbed the whole `isaacs/json-stringify-safe` ISC repository at tag `v5.0.1`,
branch `master`, commit
`3890dceab3ad14f8701e38ca74f38276abc76de5`, into `vendor/json-stringify-safe`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b`,
  ISC, copyright The ISC License Copyright (c) Isaac Z. Schlueter and Contributors;
- package name `json-stringify-safe`, version `5.0.1`, `license: ISC`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 10 files; with provenance the vendor tree has 11 files,
  13410 bytes;
- all 9 published files (`.npmignore`, `CHANGELOG.md`, `LICENSE`, `Makefile`, `README.md`, `package.json`, `stringify.js`, `test/mocha.opts`, `test/stringify_test.js`) match the pinned repository hashes;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/json-stringify-safe.js` is the separate browser-safe
ESM adapter. It exports default and named `stringify` and provenance metadata from `vendor/json-stringify-safe/stringify.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it wraps `JSON.stringify` with a serializer that replaces circular references and keeps optional replacer and cycle-replacer hooks.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic cycle-safe JSON stringify helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `json-stringify-safe`, no `.git` travelled, and all 9 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Cycle-safe JSON stringify invariants:** the helper returns the same text as `JSON.stringify` for acyclic JSON values, passes replacer function inputs through, respects indentation, preserves `undefined` results and omitted object properties, replaces circular references with `[Circular ~]` or a custom cycle replacer, and throws `TypeError` for BigInt values. Proved by fixed fixtures and 400 seeded object, array, indent and cycle cases against raw vendor and an explicit `JSON.stringify` model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/json-stringify-safe`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks cycle-safe JSON stringify from a temporary directory outside
   the repository under Node. Proved by the embedded test.
