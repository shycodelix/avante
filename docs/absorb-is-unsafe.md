# Absorb MIT is-unsafe 2.0.4 for unsafe string detection (R-783)

## Verdict

Absorbed the whole `NaturalIntelligence/is-unsafe` MIT repository at tag `v2.0.4`,
branch `main`, commit
`90f93ac66d772d0a7a3b5609e95872138be7dcb7`, into `vendor/is-unsafe`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `8e75fc0e776c62ccadb8178ece8d3daa9ba7601fb0a49b2dfb0ea9a7a5c0aa07`,
  MIT, copyright Natural Intelligence;
- package name `is-unsafe`, version `2.0.4`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are test, test:watch;
- whole repository has 39 files; with provenance the vendor tree has 40 files,
  164925 bytes;
- all 16 published files (`LICENSE`, `README.md`, `package.json`, `src/contexts/html.js`, `src/contexts/log.js`, `src/contexts/nosql.js`, `src/contexts/redos.js`, `src/contexts/shell.js`, `src/contexts/sql-strict.js`, `src/contexts/sql.js`, `src/contexts/svg.js`, `src/contexts/xml.js`, `src/index.cjs`, `src/index.d.ts`, `src/index.js`, `src/util/decode-entities.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-unsafe.js` is the separate browser-safe
ESM adapter. It exports `isUnsafe`, the reason and multi-match helpers, and every named context list. The vendor source is the pure ESM `src/index.js` module and its context modules
and has no Node API; unsafe string detection checks HTML, XML, SVG, SQL, strict SQL, shell, ReDoS, NoSQL and log contexts.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share unsafe string detection helpers.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-unsafe`, no `.git` travelled, and all 16 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, test, test:watch. Proved by the upstream-pin
   test.
3. **Adapter parity:** `isUnsafe` equals the raw vendor export on fixed inputs
   and 400 seeded values. Proved by fixed and seeded tests.
4. **context safety predicate model:** the boolean result, first reason and all-match list match raw vendor output and the explicit threat/safe model for each context
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-unsafe`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks unsafe string detection across contexts from a temporary directory outside
   the repository under Node. Proved by the embedded test.
