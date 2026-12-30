# Absorb ISC is-domain-name for deterministic domain-name checks in config and report inputs (R-709)

## Verdict

Absorbed the whole `emilbayes/is-domain-name` ISC repository at tag `v1.0.1`,
branch `master`, commit
`dfc2cdb11e6cea752dec06745a0af7851a5bffae`, into `vendor/is-domain-name`.
No speed target applies to this row.

At pin time:

- `LICENSE.md` sha256
  `7fe7c7caf20567222be41181726760fa469d0442c3c3de3b8f6c61cbec48a114`,
  ISC, copyright Emil Bay;
- package name `is-domain-name`, version `1.0.1`, `license: ISC`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test script;
- whole repository has 5 files; with provenance the vendor tree has 6 files,
  8570 bytes;
- all 5 published files (`LICENSE.md`, `README.md`, `index.js`,
  `package.json`, `test.js`) match the pinned repository hashes;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-domain-name.js` is the separate
browser-safe ESM adapter. It exports default and named `isDomainName` and
provenance metadata from `vendor/is-domain-name/index.js`. The vendor source
is pure CommonJS JavaScript with no Node API. Browser safety is source-level
plus Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing config and report code does not share a domain-name check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `is-domain-name`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install or prepare hook, only the dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isDomainName` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Domain-name invariants:** strings shorter than 2 or longer than 255
   characters return `false`; without `rootDot`, a trailing dot returns
   `false`; with `rootDot: true`, a trailing dot is required; labels allow
   letters, digits and inner dashes only; results are boolean and repeatable;
   inputs are not mutated. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor and an explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-domain-name`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
