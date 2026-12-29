# Absorb MIT p-is-promise for deterministic promise checks (R-641)

## Verdict

Absorbed the whole `sindresorhus/p-is-promise` MIT repository at tag `v4.0.0`,
commit `e4ca18e2cdde865e0809b0e97e5803436918528d`, into `vendor/p-is-promise`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `p-is-promise`, version `4.0.0`, `license: MIT`,
  `type: module`, exports `./index.js`, engines Node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `p-is-promise@4.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 14 files; with provenance the
  vendor tree has 15 files, 6339 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/p-is-promise.js` is the separate browser-safe
ESM adapter. It imports `vendor/p-is-promise/index.js`, exports the default
`isPromise` function and exports provenance metadata. The module is plain ESM
with no Node API, so browser safety is proved by source inspection and Node
import. No browser build or browser run was made here.

## Call-site evaluation

Existing modules use their own small promise checks and no shared helper has
these exact semantics. **0 existing production call sites were changed**, no
code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `p-is-promise`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `isPromise` equals the raw vendored function on fixed
   and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Promise and thenable invariants:** native `Promise` instances are true;
   non-object and non-function values are false; an object or function is true
   exactly when both `then` and `catch` are functions; then-only, catch-only,
   non-function and plain objects are false. Proved by fixed cases and 400
   seeded parity inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/p-is-promise`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and classifies promises from a temporary directory outside the
   repository. Proved by the embedded test.
