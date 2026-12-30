# Absorb MIT object-assign for deterministic object copying in config (R-665)

## Verdict

Absorbed the whole `sindresorhus/object-assign` MIT repository at tag
`v4.1.1`, commit `a89774b252c91612203876984bbd6addbe3b5a0e`, into
`vendor/object-assign`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c`, MIT,
  copyright Sindre Sorhus;
- package name `object-assign`, version `4.1.1`, `license: MIT`, `main`
  defaults to `index.js`, engines node `>=0.10.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublish` hook; scripts are only dev `test` and `bench`;
- the whole repository has 10 files; with provenance the vendor tree has 11
  files, 10384 bytes;
- `index.js` is the main entry and exists in the repo; all 4 published
  package files (`index.js`, `license`, `package.json`, `readme.md`) match
  repo hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only ESM boundary

`packages/avante-engine-sdk/src/object-assign.js` is the separate Node-only ESM adapter. It exports default and named `assign` and provenance metadata
from `vendor/object-assign/index.js`. The vendored runtime is CommonJS, so
the adapter relies on Node CJS interop. Browser safety is not claimed.
**No browser run was made** and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config readers already copy objects with explicit field handling and
do not share an ES2015 `Object.assign` ponyfill. **0 existing production call sites were changed**, no code was deleted, and nothing can be safely halved.
No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `object-assign`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev `test`/`bench` scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `assign` equals the raw vendor export on fixed and 400
   seeded inputs. Proved by fixed and seeded tests.
4. **Assignment invariants:** the returned value is the same target object;
   later sources overwrite earlier keys; null and undefined sources are
   ignored; enumerable own string and symbol keys copy in source order;
   inherited and non-enumerable own keys do not copy; null or undefined
   target throws `TypeError`; sources are not mutated; results deep-equal
   raw vendor output for every seeded case. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/object-assign`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** the adapter imports the CommonJS vendor main; the
   vendor runtime uses `module.exports` and is not browser-safe, no browser
   safety is claimed, and docs state no browser run. Proved by the boundary
   test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and copies objects from a temporary directory outside the
   repository under Node. Proved by the embedded test.
