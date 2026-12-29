# Absorb ISC npm/ssri for deterministic Subresource Integrity hashes (R-618)

## Verdict

Absorbed the whole `npm/ssri` ISC repository at tag `v14.0.0`, commit
`b70a4da34d0ead6cf258b5499298f727e3cbc4b5`, into `vendor/ssri`, with its
nested `minipass` runtime dependency under
`vendor/ssri/node_modules/minipass/`. No speed target applies to this row,
and no security or cryptographic-strength claim is made.

At pin time:

- ssri `LICENSE.md` sha256
  `3749709146345fa15546aaba4e3ab1b3b92a4d930077b5bc32d90815cb63afaf`, ISC,
  copyright npm, Inc.;
- package name `ssri`, version `14.0.0`, `license: ISC`, CommonJS main
  `lib/index.js`, engine `^22.22.2 || ^24.15.0 || >=26.0.0` recorded but the
  runtime file uses only plain JavaScript plus `node:crypto` and `minipass`;
- `dependencies`: `minipass ^7.0.3`; zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no
  preinstall/install/postinstall/prepare hook (scripts are test/lint/release
  helpers only);
- published `ssri@14.0.0` npm tarball has 4 runtime/package files and all 4
  hashes match the pinned repository files (LICENSE.md, README.md,
  package.json, lib/index.js); whole ssri repo has 44 files;
- nested `minipass 7.0.3` at commit
  `8d95dcac2d3e769bbb8e66d721ce8359a1380d42`, ISC, `LICENSE` sha256
  `833faa18ac4b83a6372c05b3643d0d44ecd27d6627b8cd19b0f48fe74260cf39`,
  zero runtime deps/peers/optional, CommonJS main `./dist/cjs/index.js` with
  `exports.require.default` pointing to the same file; it has an upstream
  `prepare` build script (tsc build) and no preinstall/install/postinstall
  hook; the published `minipass@7.0.3` tarball has 13 files: repo matches
  LICENSE, README.md and package.json, while the 10 `dist/` files are
  published build output absent from git, kept unchanged at their published
  hashes; whole minipass repo has 225 files;
- `vendor/ssri` has 280 files and 778227 bytes including provenance and the
  nested tree; `.git` is absent; no upstream file was edited.

Minipass 7.0.3 is pinned because it satisfies `^7.0.3` and is ISC; later
minipass 7.1.x releases are BlueOak-1.0.0, which is not on the allowed list,
so they were not used.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/ssri.js` is the separate Node-only adapter.
It loads `vendor/ssri/lib/index.js` through `createRequire`, exports `parse`,
`stringify`, `fromHex`, `fromData`, `fromStream`, `checkData`, `checkStream`,
`integrityStream`, `create`, the namespace and provenance metadata. ssri
requires `node:crypto` and streams through `minipass`; the adapter uses
`node:module`. Therefore **browser safety is not claimed** and no browser ESM
wiring is made. The embedded mirror includes the adapter and reachable
CommonJS ssri and minipass runtime files.

## Call-site evaluation

No hand-written Subresource Integrity parsing, serialization or comparison
exists in production JavaScript scripts or SDK source. Existing
`node:crypto` `createHash` uses produce hex fingerprints, source stamps or
cache keys (for example `scripts/vendor-agents.mjs`, `scripts/sources.mjs`,
`scripts/api-types-doc.mjs`); none parses or compares `sha256-`/`sha384-`/
`sha512-` SRI strings with options, strict filtering, `fromData` generation
or `checkData` matching. Therefore **0 existing production call sites were
changed**, no code was deleted, and no SRI logic is duplicated that can be
safely replaced. Nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part and nested tree:** every vendored file matches the
   registry manifest, ssri and minipass ISC licence hashes match, provenance
   and notices name both packages, no `.git` travelled, and published ssri
   files and minipass dist files match their pinned hashes. Proved by the
   vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, exact `minipass ^7.0.3` edge resolved to
   ISC 7.0.3, zero peers/optional, no ssri install/prepare hook, minipass only
   its upstream `prepare` build script and no install hook. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored CommonJS
   exports on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **SRI invariants:** `fromData` matches the standard base64 SHA digest for
   `sha256`/`sha384`/`sha512`; parsed strings round-trip through `stringify`;
   `?option` metadata survives;    `checkData` accepts matching bytes and returns false
   for different bytes, while `checkStream` resolves on matching bytes and
   rejects with code `EINTEGRITY` on different bytes; `fromHex` produces the
   matching base64 digest; `match`, `hexDigest`, `pickAlgorithm`, `concat`,
   strict parsing and async stream generation/checking keep upstream behavior;
   repeated calls do not mutate input buffers. Proved by fixed cases and 200 seeded payloads.
5. **No-copy and separate wiring:** vendor files stay under `vendor/ssri`, no
   production source imports the adapter or performs SRI parsing, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter uses `node:module`, vendor runtime uses
   `node:crypto`, docs make no browser-safety claim. Proved by the
   source-boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   ssri/minipass CommonJS files and computes/checks an SRI hash from a
   temporary directory outside the repository. Proved by the embedded test.
