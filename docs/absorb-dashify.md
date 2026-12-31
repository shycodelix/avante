# undefined (R-754)

## Verdict

Absorbed the whole `jonschlinkert/dashify` MIT repository at tag `2.0.0`,
branch `master`, commit
`fa443fb71e6be2f1f030514d8a52d318bd7c46fa`, into `vendor/dashify`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2015-present, Jon Schlinkert.;
- package name `dashify`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 12 files; with provenance the vendor tree has 13 files,
  15706 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/dashify.js` is the separate browser-safe
ESM adapter. It exports default and named `dashify` and provenance metadata from `vendor/dashify/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it converts camelCase, spaced and punctuation-separated strings into a lowercase dashed key.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a dashed-key helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `dashify`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Dashify invariants:** the helper lowercases letters, separates lower-to-upper camelCase boundaries, trims outer whitespace, turns non-word characters into dashes except accented letters, removes leading and trailing dashes, keeps underscores, collapses repeated inner dashes only when `condense` is true, and throws `TypeError` for non-string inputs. Proved by fixed fixtures and 400 seeded strings and option objects against raw vendor and an explicit transform model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/dashify`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks dashed string keys from a temporary directory outside
   the repository under Node. Proved by the embedded test.
