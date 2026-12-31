# Absorb MIT querystringify 2.2.0 for URL query handling (R-778)

## Verdict

Absorbed the whole `unshiftio/querystringify` MIT repository at tag `2.2.0`,
branch `master`, commit
`73db95a504f988dce3f790e174e298ceb2b46a8e`, into `vendor/querystringify`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `3b2a6a268aa815dec121d614245e03b5c68db1f044d5b525e36db7d5dc7fb9c3`,
  MIT, copyright Unshift.io, Arnout Kazemier, the Contributors;
- package name `querystringify`, version `2.2.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test and watch;
- whole repository has 9 files; with provenance the vendor tree has 10 files,
  11619 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/querystringify.js` is the separate browser-safe
ESM adapter. It exports default and named `querystringify` and provenance metadata from `vendor/querystringify/index.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it parses query strings into plain objects with plus and percent decoding, skips duplicates and malformed fields, and stringifies plain objects with optional prefixes and empty values.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 28 (R-784) wired one existing production call site:
`packages/avante-engine-sdk/src/apps-providers.js` `query(params)` (imports
`./querystringify.js`). Before, `URLSearchParams` encoded a space as `+` and
percent-encoded `!*'()~`. After, querystringify encodes spaces as `%20` and
leaves `!*'()~` literal, while the old empty/null/undefined filter is kept.
**1 existing production call site was changed**: 3 lines removed and 4 lines
added in `apps-providers.js`; nothing can be safely halved further. Proved by
the pass 28 fail-before/pass-after property test.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `querystringify`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test and watch. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Query parsing and stringifying invariants:** the parser extracts key-value pairs with optional equals signs, decodes plus signs as spaces, omits malformed percent encodings, keeps the first duplicate key and ignores keys that collide with inherited object properties, while the stringifier keeps own enumerable keys, turns null, undefined and NaN values into empty values, percent-encodes keys and values, skips unencodable lone surrogates, and applies the supplied string prefix, question mark for non-string prefixes, or no prefix for an empty string. Proved by fixed fixtures and 400 seeded objects and query strings against raw vendor and explicit query parsing and stringifying models.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/querystringify`, the adapter is imported only by the recorded call
   site in `packages/avante-engine-sdk/src/apps-providers.js`, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks URL query parsing and stringifying from a temporary directory outside
   the repository under Node. Proved by the embedded test.
