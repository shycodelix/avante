# Absorb MIT p-defer for deterministic deferred promises (R-640)

## Verdict

Absorbed the whole `sindresorhus/p-defer` MIT repository at tag `v4.0.1`,
commit `0f829029b6aae3f5699b1ea8838d3eea65fc98c2`, into `vendor/p-defer`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `p-defer`, version `4.0.1`, `license: MIT`, `type: module`,
  exports `./index.js`, `sideEffects: false`, engines Node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `p-defer@4.0.1` npm tarball has 5 files (index.js, index.d.ts,
  license, package.json, readme.md); all 5 match the pinned repository hashes.
  The whole repository has 13 files; with provenance the vendor tree has 14
  files, 5991 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/p-defer.js` is the separate browser-safe ESM
adapter. It imports `vendor/p-defer/index.js`, exports the default `pDefer`
function and exports provenance metadata. The module is plain ESM with no Node
API, so browser safety is proved by source inspection and Node import. No
browser build or browser run was made here.

## Call-site evaluation

No production JavaScript creates a deferred promise through an equivalent
shared helper. **0 existing production call sites were changed**, no code was
deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `p-defer`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity and deferred shape:** `pDefer` equals the raw vendored
   function, returns a fresh object with `promise`, `resolve` and `reject`,
   and the promise is a real `Promise`. Proved by fixed and 400 seeded tests.
4. **Settlement invariants:** resolving settles the promise with the first
   value, rejecting settles it with the first error, a second settlement
   attempt does not change the outcome, and separate deferreds are independent.
   Proved by fixed cases and 400 seeded parity inputs against raw vendor
   output.
5. **No-copy and separate wiring:** vendor files stay under `vendor/p-defer`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and settles a deferred from a temporary directory outside the
   repository. Proved by the embedded test.
