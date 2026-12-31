# undefined (R-755)

## Verdict

Absorbed the whole `stevemao/trim-off-newlines` MIT repository at tag `v1.0.3`,
branch `master`, commit
`c3b28d395cf249f77803e9e42e302d129e8b8a8f`, into `vendor/trim-off-newlines`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `7fc8259528842b80448511b520c421b4b86b238d2eac8f2cc9ffe2ef9793f832`,
  MIT, copyright The MIT License (MIT) Copyright (c) Steve Mao <maochenyan@gmail.com> (github.com/stevemao);
- package name `trim-off-newlines`, version `1.0.3`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  6841 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/trim-off-newlines.js` is the separate browser-safe
ESM adapter. It exports default and named `trimOffNewlines` and provenance metadata from `vendor/trim-off-newlines/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it removes only leading and trailing carriage-return and line-feed characters from a string.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a newline-boundary trim helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `trim-off-newlines`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Newline-trim invariants:** the helper removes leading and trailing CR and LF characters only, keeps spaces, tabs and inner newlines unchanged, returns an empty string for an empty or all-newline string, and returns a non-empty result that starts and ends with a non-newline character. Proved by fixed fixtures and 400 seeded strings against raw vendor and an explicit boundary-trim model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/trim-off-newlines`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks newline trimming from a temporary directory outside
   the repository under Node. Proved by the embedded test.
