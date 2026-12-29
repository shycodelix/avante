# Absorb ISC validate-npm-package-name for deterministic package-name validation (R-621)

## Verdict

Absorbed the whole `npm/validate-npm-package-name` ISC repository at tag `v8.0.0`,
commit `f26d9a9778fcc47bd44fd65f9991c9960e67b282`, into
`vendor/validate-npm-package-name`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `f3e1645267f7dd77ee6545283cc1766e5883e8fb3b5088fe2cfb995defbb3dde`, ISC,
  copyright 2015 npm, Inc;
- package name `validate-npm-package-name`, version `8.0.0`, `license: ISC`,
  CommonJS `lib/index.js`, engines Node `^22.22.2 || ^24.15.0 || >=26.0.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies, no install/prepare hooks;
  devDependencies are test tooling only;
- published `validate-npm-package-name@8.0.0` npm tarball has 5 runtime/package
  files and all 5 hashes match the pinned repository files; the whole repo has
  32 files plus provenance = 33 files, 72225 bytes;
- node engines are a documented upstream requirement; this environment runs
  Node 24;
- allowed licence list unchanged; ISC was already allowed.

## Separate adapter and Node boundary

`packages/avante-engine-sdk/src/validate-npm-package-name.js` is the separate
adapter. It loads the vendor CommonJS entry through `node:module`
`createRequire` and exports `validate` plus provenance metadata. The runtime
source uses only `require('./builtin-modules.json')` and `module.exports`.
Because the vendor package is CommonJS and the adapter uses `node:module`, this
row makes no native browser ESM safety claim. The embedded mirror includes the
adapter and the reachable CommonJS vendor files and is tested in Node.

## Call-site evaluation

No production JavaScript script or SDK file contains a hand-written npm
package-name validator. `scripts/build-embedded.mjs` splits bare package
specifiers to resolve nested vendor modules, and does not validate package
names. No equivalent validator exists to replace, so **0 existing production
call sites were changed**, no code was deleted, and no package-name validation
logic is duplicated that can be safely replaced. Nothing can be safely halved.
No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `validate-npm-package-name`, no `.git` travelled, and all published
   files match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install/prepare hooks, no bundled dependencies. Proved by the
   upstream-pin test.
3. **Adapter parity:** the adapter function equals the raw vendored CommonJS
   export on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Validation invariants:** fixed cases keep exact error and warning text
   and order for null/undefined/non-strings, empty names, leading `.`/`-`/`_`,
   leading/trailing spaces, `node_modules`/`favicon.ico`, core module
   warnings, length warnings, capitals, special characters and scoped names;
   `validForNewPackages` is true only when errors and warnings are empty;
   `validForOldPackages` is true when errors are empty; empty warning/error
   arrays are omitted; outputs are deterministic and fresh objects; seeded
   inputs match the raw vendor export. Proved by fixed cases and 300 seeded
   inputs.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/validate-npm-package-name`, no production source imports the
   adapter or validates package names, and `check-absorb` passes. Proved by
   the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter uses `createRequire`, runtime source uses
   only its JSON data and CommonJS export, and docs make no browser-safety
   claim. Proved by the source-boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and validates names from a temporary directory outside the
   repository. Proved by the embedded test.
