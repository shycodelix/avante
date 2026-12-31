# Absorb MIT wrap-text 2.0.0 for width-based text wrapping (R-773)

## Verdict

Absorbed the whole `IonicaBizau/wrap-text` MIT repository at tag `2.0.0`,
branch `master`, commit
`9a35cd99d001f84fc594f2a89a40b67c100c44fc`, into `vendor/wrap-text`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489`,
  MIT, copyright The MIT License (MIT) Copyright (c) 2016-26 Ionică Bizău <bizauionica@gmail.com> (https://ionicabizau.net);
- package name `wrap-text`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  14780 bytes;
- all 4 published files (`LICENSE`, `README.md`, `lib/index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/wrap-text.js` is the separate browser-safe
ESM adapter. It exports default and named `wrapText` and provenance metadata from `vendor/wrap-text/lib/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it wraps space-separated words at a width with parseInt coercion and a configurable string separator.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a width-based text wrapping helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `wrap-text`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Text-wrapping invariants:** the helper splits the input on single spaces, uses `parseInt(width) || 80`, uses a string separator or LF for non-string separators, adds a space between words in the current line when the current word fits, pushes the current line and starts the next line when a word does not fit, drops an empty final line, and throws `TypeError` when the input has no string split method. Proved by fixed fixtures and 400 seeded texts, width values, coercions and separators against raw vendor and an explicit token-wrapping model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/wrap-text`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks width-based text wrapping from a temporary directory outside
   the repository under Node. Proved by the embedded test.
