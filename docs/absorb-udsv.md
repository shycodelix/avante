# Absorb MIT udsv 0.7.3 for CSV parsing (R-780)

## Verdict

Absorbed the whole `leeoniya/uDSV` MIT repository at tag `0.7.3`,
branch `main`, commit
`c11a444b26419b5a3c4db9c5c5400a4328e7741b`, into `vendor/udsv`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4ebb5c3e1e70e45ca531bcb89444b03379eebc41bea88ef29ef9ec8ed891b07d`,
  MIT, copyright Leon Sorokin;
- package name `udsv`, version `0.7.3`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are build, test;
- whole repository has 98 files; with provenance the vendor tree has 99 files,
  498816 bytes;
- all 8 published files (`LICENSE`, `README.md`, `dist/uDSV.cjs.js`, `dist/uDSV.d.ts`, `dist/uDSV.iife.js`, `dist/uDSV.iife.min.js`, `dist/uDSV.mjs`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/udsv.js` is the separate browser-safe
ESM adapter. It re-exports the vendor `udsv` object with `inferSchema` and `initParser`. The vendor source is the built CommonJS `dist/uDSV.cjs.js` bundle
and has no Node API; CSV parsing includes quoted fields, type inference and typed rows.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 29 (R-785) wired one existing production call site:
`packages/avante-engine-sdk/src/artifacts.js` `parseCsv` (imports
`./udsv.js`). Before, a hand-written loop parsed CSV rows. After, uDSV
parses the rows with `inferSchema(..., { header: () => [] })` so the header
row stays in the result; BOM handling, blank-row filtering, CRLF/LF, quoted
fields and embedded newlines are kept. A literal quote inside an unquoted
field (`a,b\n1,x"y\n`) stays literal and does not swallow the row break, as
the old parser did.
**1 existing production call site was changed**: 24 lines removed and 11
lines added in `artifacts.js`; nothing can be safely halved further. This is a
correctness fix, proved by the pass 29 fail-before/pass-after property test.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `udsv`, no `.git` travelled, and all 8 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, build, test. Proved by the upstream-pin
   test.
3. **Adapter parity:** `udsv` equals the raw vendor export on fixed inputs
   and 400 seeded values. Proved by fixed and seeded tests.
4. **CSV parsing and typing model:** quoted fields decode doubled quotes, typed rows match the explicit model and raw `typedObjs`/`stringObjs` output
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/udsv`, the adapter is imported only by the recorded call site in
   `packages/avante-engine-sdk/src/artifacts.js`, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks CSV parsing and type inference from a temporary directory outside
   the repository under Node. Proved by the embedded test.
