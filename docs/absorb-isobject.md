# Absorb MIT isobject for deterministic object checks (R-653)

## Verdict

Absorbed the whole `jonschlinkert/isobject` MIT repository at tag `4.1.1`,
commit `5095eb3cd1de505ef4ba6924a2d3cef4908902e6`, into `vendor/isobject`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `0ead7e8cd8b0bc66a981ee69acaf1297ffa838cfce1b156a039bb24f997c0a27`, MIT,
  copyright Jon Schlinkert;
- package name `isobject`, version `4.1.1`, `license: MIT`, CommonJS
  `main: index.cjs.js`, ESM source `module: index.js`, `types: index.d.ts`,
  no `type`, no `exports`, no browser field, engines not set;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies
  (`rollup`) for the build;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook. The tag has `build` (`rollup -i index.js -o
  index.cjs.js -f cjs`) and `prepublish` (`npm run build`) scripts, and does
  not track the generated `index.cjs.js` file. No build hook was run. The
  generated `index.cjs.js` was copied byte-for-byte from the published
  `isobject@4.1.1` npm tarball, so all 6 published package files are present
  in the vendor tree with their upstream hashes;
- the tag repository has 13 files; with the generated published
  `index.cjs.js` and provenance the vendor tree has 15 files, 9739 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/isobject.js` is the separate adapter. It
exports the default and named `isObject` function and provenance metadata
from `vendor/isobject/index.cjs.js`. The package entry is CommonJS. The
repository also contains an ESM source file `index.js` named by `module`, but
the package has no `"type": "module"`, so Node treats `.js` there as CommonJS
and cannot load that ESM source directly. The adapter therefore uses the
published CommonJS entry and relies on Node's CommonJS interop for ESM
callers. It is **Node-only**. Browser safety is not claimed and no browser
build or browser run was made. Proved by Node import, including from the
embedded mirror outside the repository.

## Call-site evaluation

Existing modules check object shape locally; no shared helper has this exact
`typeof` plus array check. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `isobject`, no `.git` travelled, and all 6 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook; documented dev-only `build` and `prepublish`
   scripts were not run. Proved by the upstream-pin test.
3. **Adapter parity:** `isObject` equals the raw vendored export on fixed and
   400 seeded inputs. Proved by fixed and seeded tests.
4. **Object predicate invariant:** `isObject(value)` is true exactly when
   `value != null && typeof value === "object" && Array.isArray(value) ===
   false`. Plain objects, arrays, null, undefined, primitives, functions,
   dates, regexps, maps and sets follow that rule. Proved by fixed fixtures
   and 400 seeded parity inputs against raw vendor output plus the formula
   invariant.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/isobject`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter and vendor runtime are CommonJS interop
   only, with no ESM export loadable by Node in the vendor package, no
   browser field or build, and docs state Node-only and no browser run.
   Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks objects from a temporary directory outside the
   repository under Node. Proved by the embedded test.
