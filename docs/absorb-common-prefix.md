# Absorb MIT common-prefix 1.1.0 for common string prefixes (R-772)

## Verdict

Absorbed the whole `hughsk/common-prefix` MIT repository at tag `v1.1.0`,
branch `master`, commit
`3525a73ef8f9475d918a3c37e6473a3f3251e032`, into `vendor/common-prefix`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b`,
  MIT, copyright Hugh Kennedy <hughskennedy@gmail.com> (http://hughsk.io/); LICENSE.md has no copyright line;
- package name `common-prefix`, version `1.1.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 7 files; with provenance the vendor tree has 8 files,
  4269 bytes;
- all 5 published files (`.npmignore`, `LICENSE.md`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/common-prefix.js` is the separate browser-safe
ESM adapter. It exports default and named `commonPrefix` and provenance metadata from `vendor/common-prefix/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it returns the longest common prefix across an array of strings.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a common string prefix helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `common-prefix`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Common-prefix invariants:** the helper throws `Error` for a non-array, treats a falsy first element as an empty string and returns an empty prefix, returns the first string for a single string, returns the shared leading characters across all strings for string arrays, and throws `TypeError` when a later element is not string-like and the common length is positive. Proved by fixed fixtures and 400 seeded arrays of ASCII, accented, astral and empty strings against raw vendor and an explicit prefix-scan model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/common-prefix`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks common string prefix from a temporary directory outside
   the repository under Node. Proved by the embedded test.
