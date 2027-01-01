# Absorb MIT toml 5.0.1 and replace hand-written Cargo.toml parsing (R-790)

## Verdict

Absorbed the whole `BinaryMuse/toml-node` MIT repository at tag `v5.0.1`,
commit `9ebfa698682500bbd30ce28e612ecc0208d9f70e`, branch `main`, into
`vendor/toml`. No speed target applies to this row and no speed claim is made.

At pin time:

- `LICENSE` sha256
  `655fd92753bf55d35c30781173e8d6e6baaf9e1b6c8bb3d49ad742de1f9fb2f8`,
  MIT, copyright Michelle Tilley;
- package name `toml`, version `5.0.1`, `license: MIT`, Node `>=20`;
- TOML v1.1.0 parser/compiler in pure CommonJS JavaScript, zero runtime,
  peer, optional or bundled dependencies; devDependencies are
  `@js-temporal/polyfill` and `peggy`; scripts are build/test/publish-only
  (`prepublishOnly` only builds on publish), with no preinstall, install,
  prepare, prepack or prepublish hook;
- whole repository has 29 files; with provenance the vendor tree has 30 files,
  215288 bytes;
- all 6 published files (`index.js`, `index.d.ts`, `lib/parser.js`,
  `lib/compiler.js`, `package.json`, `LICENSE`) match their pinned hashes;
- allowed licence list unchanged; MIT was already allowed;
- counts after absorb: 281 repos / 268 whole-tree / 13 component-scoped /
  342 licences.

## Separate adapter and call sites

`packages/avante-engine-sdk/src/toml.js` is a separate Node-only ESM adapter.
The vendored package is CommonJS, so this is not claimed browser-safe and no
browser run was made. It exports `toml`, `parseToml`, `cargoPackageVersion`,
`cargoFeatures` and provenance metadata. Vendor files stay under `vendor/toml`
and are never copied into Avante's MIT source tree.

Two real engine call sites now use the adapter:

1. `scripts/sync-avante.mjs`: `crateVersion(relative)` now calls
   `cargoPackageVersion(readFileSync(...))` instead of the hand regex
   `/^\s*version\s*=\s*"([^"]+)"/m`. The old regex returned a dependency
   `version` when `[dependencies.*]` appeared before `[package]`; the parser
   returns the real `[package].version`.
2. `scripts/check-wasm-budget.mjs`: the line-by-line `[features]` scanner now
   calls `cargoFeatures(readFileSync(CRATE, "utf8"))`. The old scanner kept
   quotes around a quoted feature name (so `"bindings"` did not satisfy
   `bindings`) and treated a multi-line empty `default = [\n]` as non-empty
   text; the parser returns the real feature names and empty `default` array.

Production lines removed vs added: **23 removed, 10 added** across those two
scripts (`scripts/sync-avante.mjs` 3/3, `scripts/check-wasm-budget.mjs` 7
added / 20 removed), net **-13 lines**. No further halving is possible without
dropping the TOML parser, the two real call sites or the fail-before/pass-after
proof.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the registry
   manifest, the MIT licence hash matches, provenance and notices name `toml`,
   no `.git` travelled, and the published files match pinned hashes. Proved by
   `scripts/test-toml.mjs` and `scripts/check-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional, no
   install or prepare hook, dev-only scripts. Proved by the upstream-pin test.
3. **Version invariant:** `cargoPackageVersion` returns `[package].version`
   regardless of where dependency `version` keys appear. Fail-before: the old
   regex on `[dependencies.serde] version = "1.0.0"` before
   `[package] version = "0.2.130"` returns `"1.0.0"`. Pass-after: the TOML
   parser returns `"0.2.130"`; absent `[package].version` returns `null`.
   Proved by the named fail-before/pass-after test and 16 seeded rounds.
4. **Feature invariant:** `cargoFeatures` returns the decoded `[features]`
   table, including quoted feature names and a multi-line empty `default`
   array. Fail-before: the old line scanner misses `bindings` and does not see
   `default` as `[]`. Pass-after: the TOML parser returns
   `bindings = ["dep:wasm-bindgen"]`, `default = []`, `tier-low = []`. Proved
   by the named fail-before/pass-after test and seeded property test.
5. **Real call-site wiring:** both engine scripts import the adapter and keep
   no hand-written version regex or `[features]` line scanner. Proved by the
   call-site test and `node scripts/check-wasm-budget.mjs`; the old regex and
   line scanner are deleted.
6. **No-copy and separate wiring:** vendor files stay under `vendor/toml`, and
   `check-absorb` passes. Proved by the vendor test and `check-absorb`.
7. **Embedded mirror:** the embedded copy includes the adapter, reachable
   `index.js`, `lib/parser.js`, `lib/compiler.js`, package metadata, licence
   and provenance, and parses Cargo.toml from a temporary directory outside the
   repository under Node. Proved by the embedded test.
