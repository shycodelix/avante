# Absorb BSD-3-Clause sprintf-js for deterministic formatted strings in config and report inputs (R-743)

## Verdict

Absorbed the whole `alexei/sprintf.js` BSD-3-Clause repository at tag `1.1.3`,
branch `master`, commit
`3a0d8c26d291b5bd9f1974877ecc50739921d6f5`, into `vendor/sprintf-js`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `f8287e4dd9480be58c56aca4a55c23b782c43a86e69aabad78fff4df0d29edef`,
  BSD-3-Clause, copyright Copyright (c) 2007-present, Alexandru Mărășteanu <hello@alexei.ro>;
- package name `sprintf-js`, version `1.1.3`, `license: BSD-3-Clause`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are lint, lint:fix, pretest and test;
- whole repository has 25 files; with provenance the vendor tree has 26 files,
  209716 bytes;
- all 11 published files (`CONTRIBUTORS.md`, `LICENSE`, `README.md`, `dist/.gitattributes`, `dist/angular-sprintf.min.js`, `dist/angular-sprintf.min.js.map`, `dist/sprintf.min.js`, `dist/sprintf.min.js.map`, `package.json`, `src/angular-sprintf.js`, `src/sprintf.js`) match the pinned repository hashes;
- allowed licence list unchanged; BSD-3-Clause was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/sprintf-js.js` is the separate browser-safe
ESM adapter. It exports default `sprintfJs` plus named `sprintf` and `vsprintf` and provenance metadata from `vendor/sprintf-js/src/sprintf.js`. The vendor source is pure CommonJS/UMD JavaScript
and has no Node API; it formats strings with `sprintf` and array arguments with `vsprintf`.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a deterministic formatting helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the BSD-3-Clause licence hash matches, provenance and notices
   name `sprintf-js`, no `.git` travelled, and all 11 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** BSD-3-Clause, zero runtime deps, zero peers/optional,
   no install or prepare hook, lint, lint:fix, pretest and test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **String formatting invariants:** `sprintf` and `vsprintf` honour integer, string, hex, octal, binary, float, JSON, positional, named, flag, width and precision placeholders, return the same output for the same format and arguments, and keep `vsprintf` bound to array arguments. Proved by fixed fixtures and 400 seeded formatted strings against raw vendor and an explicit JavaScript model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/sprintf-js`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks string formatting from a temporary directory outside
   the repository under Node. Proved by the embedded test.
