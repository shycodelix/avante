# Absorb MIT is-primitive for deterministic primitive checks in config and report values (R-673)

## Verdict

Absorbed the whole `jonschlinkert/is-primitive` MIT repository at tag
`3.0.1`, branch `master`, commit
`b22c524da5cbac075f14145780ec4b3637afd7dc`, into `vendor/is-primitive`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2`, MIT,
  copyright 2014-present Jon Schlinkert;
- package name `is-primitive`, version `3.0.1`, `license: MIT`, CommonJS
  `index.js`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no dependencies at all;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack`,
  `prepublish` or `prepublishOnly` hook; scripts are only dev `test`;
- the whole repository has 13 files; with provenance the vendor tree has 14
  files, 17589 bytes;
- all 4 published package files (`LICENSE`, `README.md`, `index.js`,
  `package.json`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-primitive.js` is the separate browser-safe
ESM adapter. It exports the default and named `isPrimitive` function and
provenance metadata from `vendor/is-primitive/index.js`. The adapter is plain
ESM; the vendor runtime is pure CommonJS JavaScript with no Node API and no
browser dependency. Browser safety is source-level plus Node import.
**No browser run was made**, and no browser build was made. Proved by Node
import, including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config readers and report writers use scattered inline type checks
and do not share a primitive predicate. **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-primitive`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test script. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isPrimitive` equals the raw vendor export on fixed and
   400 seeded values. Proved by fixed and seeded tests.
4. **Primitive invariants:** the result is always a boolean and the predicate
   is exactly `value == null || (typeof value !== "object" && typeof value !==
   "function")`; `undefined`, `null`, booleans, numbers, `NaN`, bigints,
   symbols and strings return `true`; functions, classes, plain objects,
   arrays, dates, regular expressions, boxed primitives and
   `Object.create(null)` return `false`; the input is never mutated or
   coerced. Proved by fixed fixtures and 400 seeded value factories against
   both raw vendor and the explicit predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-primitive`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither the vendor index nor the adapter uses `node:` imports,
   `process`, `Buffer` or `__dirname`; docs state browser safety is
   source-level plus Node import with no browser run. Proved by the boundary
   test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks primitives from a temporary directory outside the
   repository under Node. Proved by the embedded test.
