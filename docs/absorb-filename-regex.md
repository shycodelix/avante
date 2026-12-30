# Absorb MIT filename-regex for deterministic filename extraction in config and report inputs (R-692)

## Verdict

Absorbed the whole `regexhq/filename-regex` MIT repository at tag `2.0.1`,
branch `master`, commit
`821fec482acdb1ce3f23a804ce8a86724d02b4e6`, into `vendor/filename-regex`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e`,
  MIT, copyright 2014-2015, 2017, Jon Schlinkert;
- package name `filename-regex`, version `2.0.1`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 11 files; with provenance the vendor tree has 12
  files, 11019 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/filename-regex.js` is the separate
browser-safe ESM adapter. It exports default and named `filenameRegex` and
provenance metadata from `vendor/filename-regex/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a filename extraction helper.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `filename-regex`, no `.git` travelled, and all 4 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `filenameRegex()` equals the raw vendor export on
   fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Filename-regex invariants:** the returned value is a fresh `RegExp`
   matching `/([^\\/]+)$/`; POSIX and Windows paths match their final
   component; trailing separators, empty strings and separator-only strings
   return no match; names keep their extension; only the final component is
   captured; result shape and flags are exact. Proved by fixed fixtures and
   400 seeded parity inputs against raw vendor and an explicit matcher.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/filename-regex`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks filenames from a temporary directory outside the
   repository under Node. Proved by the embedded test.
