# undefined (R-756)

## Verdict

Absorbed the whole `sindresorhus/detect-newline` MIT repository at tag `v4.0.1`,
branch `main`, commit
`78057f25d73b201958ef7415ecde5d1ab662f2f2`, into `vendor/detect-newline`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  MIT, copyright MIT License Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com);
- package name `detect-newline`, version `4.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 14 files; with provenance the vendor tree has 15 files,
  6797 bytes;
- all 5 published files (`index.d.ts`, `index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/detect-newline.js` is the separate browser-safe
ESM adapter. It exports default and named `detectNewline`, named `detectNewlineGraceful`, and provenance metadata from `vendor/detect-newline/index.js`. The vendor source is pure ESM JavaScript
and has no Node API; it returns the dominant newline sequence in a string and a graceful fallback of LF.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a newline detection helper for config and report strings.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `detect-newline`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Newline-detection invariants:** the helper returns `\r\n` when CRLF newlines are more common than LF, returns `\n` for LF or ties, ignores lone CR characters, returns `undefined` when no LF or CRLF sequence exists, throws `TypeError` for non-string inputs, and the graceful variant returns `\n` for missing newlines or non-string inputs. Proved by fixed fixtures and 400 seeded strings against raw vendor named exports and an explicit dominant-newline model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/detect-newline`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks newline detection from a temporary directory outside
   the repository under Node. Proved by the embedded test.
