# Absorb ISC minimatch for deterministic glob matching (R-608)

## Verdict

Absorbed the whole `isaacs/minimatch` ISC repository at tag `v9.0.9`, commit
`8a10e473e2e0ff03c2d4de308f257093af2bce21`, into `vendor/minimatch`, plus the
published `v9.0.9` `dist/` build from the same release because the tagged
source is TypeScript and the repository ignores `dist/`. The pinned runtime
dependencies are nested inside the same vendor part with their own upstream
trees and licences: MIT `brace-expansion` `2.0.2` at commit
`a3efcee659ef0fb381e2b50d759c720900580a15` and MIT `balanced-match` `1.0.2`
at commit `c7412e09b95d6ad97fd1e2996f6adca7626a9ae8`. Newer minimatch releases
(v10/v11) use BlueOak-1.0.0 and are not absorbed. No speed target applies to
this row.

At pin time:

- `LICENSE` sha256
  `d11323827fa4edeaafc437cc5b91b6971b335f0127efeeb42bf5122fe8657e8f`;
- package name `minimatch`, version `9.0.9`, `license: ISC`;
- runtime dependency `brace-expansion: ^2.0.2`, no `peerDependencies`, no
  `optionalDependencies`;
- `brace-expansion@2.0.2` depends on `balanced-match: ^1.0.0`, no peers or
  optional dependencies;
- only `devDependencies` for build/test tools; upstream package metadata keeps
  its development `prepare: tshy` script, which is not run because the vendored
  tree is not installed with npm; the adapter loads the already published
  `dist/commonjs` files directly;
- ESM export `./dist/esm/index.js` and CommonJS export
  `./dist/commonjs/index.js`;
- the vendored folder has 58 upstream repository files plus 50 published
  `dist/` files, 36 nested upstream dependency files and
  `AVANTE-PROVENANCE.md`, for 145 files and 1194154 bytes. `.git` is absent.

No upstream file was edited. The registry note, `licenses.json` entries and
this document record the added `dist/` build and nested runtime dependencies.

## Separate adapter

`packages/avante-engine-sdk/src/minimatch.js` is the separate adapter. It loads
`vendor/minimatch/dist/commonjs/index.js` through `createRequire`, so Node
resolves the nested `brace-expansion` and `balanced-match` packages inside
`vendor/minimatch/node_modules/`. It re-exports the minimatch API and records
provenance metadata. No vendor file is copied into MIT source. The adapter is
for Node release/pin tooling, not browser bundles.

`scripts/build-embedded.mjs` now follows bare package specifiers only from
vendor files, resolving nested `vendor/**/node_modules` entries and copying
their package metadata/licences into the embedded mirror. Published
`dist/` and nested dependency files are pinned in the registry manifest;
`vendorRepo` preserves such files when an upstream git clone omits ignored
paths, and `scripts/test-minimatch.mjs` covers that preservation.

## Call-site evaluation

The release and pin check scripts (`scripts/check-*.mjs`, `scripts/pin-guard.mjs`,
`scripts/sync-avante.mjs`, `scripts/passes/*pin*.mjs` and
`scripts/test-release.mjs`) have no hand-written glob matcher duplicating
minimatch. They use exact SHA/string comparisons, `startsWith` path prefixes,
`git pathspec` arguments and `RegExp` parsers for specific formats. Those are
not equivalent to minimatch: for example `"vendor/foo/bar/baz.js".startsWith("vendor/foo/")`
is `true`, while `minimatch("vendor/foo/bar/baz.js", "vendor/foo/*")` is
`false` because `*` does not cross `/`; prefix checks also accept arbitrary
paths that a glob does not. Replacing those checks would change guard
behavior and is out of scope. Therefore **0 existing production call sites
were changed**, and no hand-written code was deleted or halved. The adapter is
wired as a separate module for future proved-equivalent use; no existing
release or pin rule changed.

## Invariants and proof

1. **Whole pinned part:** every vendored file matches the registry manifest,
   licence hashes match, provenance and notices list minimatch,
   brace-expansion and balanced-match, and the whole upstream source/test tree
   plus published `dist/` and nested dependency trees are present. Proved by
   the vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** minimatch `9.0.9` is ISC, declares only
   `brace-expansion: ^2.0.2`, has no peers/optional dependencies; transitive
   deps are pinned to `brace-expansion@2.0.2` and `balanced-match@1.0.2`.
   The upstream development `prepare` script is recorded and not executed.
   Proved by the upstream-pin test.
3. **Adapter parity and deterministic matching:** the adapter equals the
   published ESM vendor module for seeded patterns/paths; `minimatch(path,
   pattern, options)` equals `new Minimatch(pattern, options).match(path)` and
   `makeRe(pattern).test(path)` for valid simple patterns; brace expansion and
   options behave deterministically. Proved by seeded and edge-case tests.
4. **No-copy and separate wiring:** vendor files stay under `vendor/minimatch`,
   the adapter is the only SDK import, and no release/pin check script imports
   the adapter or contains a hand-written glob matcher. Proved by the call-site
   evaluation test and `check-absorb`.
5. **Published-file preservation:** `vendorRepo` keeps pinned `dist/` and
   nested `node_modules/` files when the source checkout omits ignored paths.
   Proved by the fail-before/pass-after property test for the R-607 fix and the
   minimatch preservation test.
6. **Embedded mirror:** the embedded copy includes the adapter, minimatch
   CommonJS runtime, nested dependencies and licences, and answers from a
   temporary directory outside the repository. Proved by the embedded test.
