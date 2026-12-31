# undefined (R-758)

## Verdict

Absorbed the whole `sindresorhus/trim-left` MIT repository at tag `v2.0.0`,
branch `main`, commit
`9f6174b5d53886aeb4e49bb22d9a3293afff1998`, into `vendor/trim-left`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `trim-left`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 10 files; with provenance the vendor tree has 11 files,
  4235 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/trim-left.js` is the separate browser-safe
ESM adapter. It exports default and named `trimLeft` and provenance metadata from `vendor/trim-left/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it removes only leading whitespace characters from a string and keeps the trailing text unchanged.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a leading-whitespace trim helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `trim-left`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Leading-trim invariants:** the helper removes only matching leading whitespace, including spaces, tabs, newlines, non-breaking spaces and BOM characters, keeps every trailing character unchanged, returns an empty string for an all-whitespace or empty string, never makes the result longer than the input, and throws `TypeError` for non-string inputs. Proved by fixed fixtures and 400 seeded strings against raw vendor and an explicit leading-match model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/trim-left`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks leading whitespace removal from a temporary directory outside
   the repository under Node. Proved by the embedded test.
