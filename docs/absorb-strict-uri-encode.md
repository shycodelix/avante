# Absorb MIT strict-uri-encode for deterministic URI component encoding in config and report inputs (R-737)

## Verdict

Absorbed the whole `kevva/strict-uri-encode` MIT repository at tag `v2.0.0`,
branch `master`, commit
`0b2dfae92f37618e1cb5f15911bb717e45b71385`, into `vendor/strict-uri-encode`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f`,
  MIT, copyright The MIT License (MIT) Copyright (c) Kevin Martensson <kevinmartensson@gmail.com> (github.com/kevva);
- package name `strict-uri-encode`, version `2.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test only;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  3684 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/strict-uri-encode.js` is the separate browser-safe
ESM adapter. It exports default and named `strictUriEncode` and provenance metadata from `vendor/strict-uri-encode/index.js`. The vendor source is pure CommonJS JavaScript
with no Node API; it encodes URI components and escapes the strict reserved characters.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a strict URI component encoder.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `strict-uri-encode`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test only. Proved by the upstream-pin
   test.
3. **Adapter parity:** `strictUriEncode` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Strict URI encoding invariants:** encoding matches `encodeURIComponent` for all characters except `!`, `'`, `(`, `)`, and `*`, which become uppercase percent escapes, leaves `A-Z`, `a-z`, `0-9`, `-`, `_`, `.` and `~` untouched, encodes non-ASCII text as UTF-8 percent escapes, coerces non-string inputs the same way as `encodeURIComponent`, and throws `URIError` for a lone surrogate. Proved by fixed fixtures and 400 seeded strings against raw vendor and an explicit model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/strict-uri-encode`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks strict URI encoding from a temporary directory outside
   the repository under Node. Proved by the embedded test.
