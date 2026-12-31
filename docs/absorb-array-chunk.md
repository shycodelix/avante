# Absorb MIT array-chunk 1.0.0 for array chunking (R-768)

## Verdict

Absorbed the whole `hzlmn/array-chunk` MIT repository at tag `1.0.0`,
branch `master`, commit
`b09446548e27ed18c1ab73276762c8dec9bd04ee`, into `vendor/array-chunk`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `62d724031843a6f3e35e6498a271dd51f630c00752dfded4f757d35bb6e7f594`,
  MIT, copyright The MIT License (MIT) Copyright (c) Oleh Kuchuk <kuchuklehjs@gmail.com>;
- package name `array-chunk`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are lint and test;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  17124 bytes;
- all 4 published files (`index.js`, `license`, `package.json`, `readme.md`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/array-chunk.js` is the separate browser-safe
ESM adapter. It exports default and named `arrayChunk` and provenance metadata from `vendor/array-chunk/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it splits an array or ArrayBuffer view into chunks with a truthy size or default size 1.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share an array chunking helper for config and report inputs.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `array-chunk`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, lint and test. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Array-chunking invariants:** the helper returns consecutive chunks of a dense array or ArrayBuffer view, uses size 1 for falsy sizes, applies JavaScript remainder semantics for non-integer and negative sizes, returns an empty array for empty arrays and ArrayBuffer views without a numeric length, throws `TypeError` for non-array values and `Error` when more than two arguments are given. Proved by fixed fixtures and 400 seeded dense, sparse, typed-array, DataView, invalid and extra-argument cases against raw vendor and an explicit chunking model.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/array-chunk`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks array chunking from a temporary directory outside
   the repository under Node. Proved by the embedded test.
