# Absorb ISC semver for deterministic semver parsing and range comparison (R-610)

## Verdict

Absorbed the whole `npm/node-semver` ISC repository at tag `v7.8.6`, commit
`b37b033b585ad5e575afeccadb426ea41bc6cea4`, into `vendor/semver`. The
published `7.8.6` npm tarball has the same 54 runtime/package files with
identical hashes and no extra files, so no published `dist/` copy is needed.
The upstream tree already holds the runtime CommonJS files. No speed target
applies to this row.

At pin time:

- `LICENSE` sha256
  `4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b`;
- package name `semver`, version `7.8.6`, `license: ISC`;
- zero runtime `dependencies`, no `peerDependencies`, no
  `optionalDependencies`;
- only `devDependencies` for lint/test tools; no `preinstall`, `install`,
  `postinstall` or `prepare` hook;
- CommonJS entry `index.js`, Node engine `>=10`;
- the vendored folder has 158 upstream repository files and
  `AVANTE-PROVENANCE.md`, for 159 files and 354233 bytes. `.git` is absent.

No upstream file was edited.

## Separate adapter

`packages/avante-engine-sdk/src/semver.js` is the separate adapter. It loads
`vendor/semver/index.js` through `createRequire`, re-exports the semver API and
records provenance metadata. No vendor file is copied into MIT source. The
adapter is for Node release/update tooling, not browser bundles. The embedded
mirror includes the adapter and the reachable vendored CommonJS runtime files.

## Call-site evaluation

The only hand-written semver-like check in production JavaScript is the
`SEMVER` regular expression in
`packages/avante-engine-sdk/src/plugin-manifest.js`
(`/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/`). It is not equivalent to
`semver.valid`: the regex accepts `1.2.3-01` while `semver.valid` returns
`null`, and the regex rejects `1.2.3-alpha+build` while `semver.valid` returns
the version string. Replacing it would change which plugin manifests pass the
guard. Other release/update version checks use exact string equality (the
`sync-avante` version lock, `package.json` checks, Cargo pin comparisons, and
shell exact version matching); they do not parse or compare semver ranges. The
Rust `update.rs` total-order helper is Rust, not JavaScript, and is not in the
adapter's call path. Therefore **0 existing production call sites were
changed**, no code was deleted, and no range comparison was duplicated.
Nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part:** every vendored file matches the registry manifest,
   licence hash matches, provenance and notices list semver, and the upstream
   repository tree is present. Published npm files were verified identical to
   the tag at claim time. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** ISC, zero runtime deps, no peers/optional deps, no
   install hooks. Proved by the upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored CommonJS
   exports on fixed and seeded inputs. Proved by the parity tests.
4. **Version parsing:** `valid` returns canonical semver or `null`, `parse`
   returns a `SemVer` whose `.version` equals `valid`, and malformed/leading-
   zero/pre-release cases keep upstream behavior. Proved by fixed cases and
   seeded valid-version fixtures.
5. **Total order:** `compare` is reflexive, antisymmetric, transitive and
   consistent with `gt`/`lt`/`eq`/`sort` on seeded versions. Proved by the
   seeded total-order test.
6. **Range membership and pre-release rules:** `satisfies` equals explicit
   `compare`/`gte`/`lt` checks for simple ranges, and default ranges exclude
   pre-release versions unless the range includes a pre-release comparator.
   Proved by fixed and seeded range cases.
7. **No-copy and separate wiring:** vendor files stay under `vendor/semver`,
   no release/pin check script imports the adapter or a duplicate semver
   parser, and `check-absorb` passes. Proved by the call-site test and
   `check-absorb`.
8. **Embedded mirror:** the embedded copy includes the adapter and runtime
   files and answers from a temporary directory outside the repository. Proved
   by the embedded test.
