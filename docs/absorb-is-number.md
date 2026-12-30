# Absorb MIT is-number for finite-number checks (R-644)

## Verdict

Absorbed the whole `jonschlinkert/is-number` MIT repository at tag `7.0.0`,
commit `98e8ff1da1a89f93d1397a24d7413ed15421c139`, into `vendor/is-number`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2`, MIT,
  copyright Jon Schlinkert;
- package name `is-number`, version `7.0.0`, `license: MIT`, CommonJS
  `main: index.js`, no `type`, no `exports`, engines Node `>=0.12.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script `mocha` only);
- the published `is-number@7.0.0` npm tarball has 4 files (LICENSE, README.md,
  index.js, package.json); all 4 match the pinned repository hashes. The whole
  repository has 15 files; with provenance the vendor tree has 16 files,
  25209 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/is-number.js` is the separate adapter. It
exports default and named `isNumber` and provenance metadata from
`vendor/is-number/index.js`. The vendored package is CommonJS with no browser
build, no browser field and no ESM export. The adapter therefore relies on
Node's CommonJS interop for ESM callers and is **Node-only**. Browser safety is
not claimed and no browser build or browser run was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing modules use local finite checks; no shared helper has these exact
string-coercion semantics. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-number`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `isNumber` equals the raw vendored export on fixed and
   400 seeded inputs. Proved by fixed and seeded tests.
4. **Finite-number predicates:** finite numbers (including `0`, `-0`, `0.1`,
   `-1.1`, `Math.*` and `Number.MAX_VALUE`) are true; `NaN`, `Infinity`,
   `-Infinity` are false; non-number and non-string values are false; blank or
   whitespace-only strings are false; any other string is true exactly when
   `Number.isFinite(Number(trimmed))` is true (numeric, hex and exponent
   strings true; non-numeric and `"Infinity"` strings false). Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor output plus the
   predicate invariant on every input.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-number`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter and vendor runtime are CommonJS interop
   only, with no ESM export in the vendor package, no browser build, and docs
   state Node-only and no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks a number from a temporary directory outside the
   repository under Node. Proved by the embedded test.
