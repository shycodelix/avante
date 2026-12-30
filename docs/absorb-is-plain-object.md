# Absorb MIT is-plain-object for deterministic plain-object checks (R-654)

## Verdict

Absorbed the whole `jonschlinkert/is-plain-object` MIT repository at tag
`v5.1.0`, commit `74620fdf57c9d2809c6b0d112bb12ceaae3d7308`, into
`vendor/is-plain-object`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150`, MIT,
  copyright Jon Schlinkert;
- package name `is-plain-object`, version `5.1.0`, `license: MIT`, CommonJS
  `main: dist/is-plain-object.js`, ESM `module: dist/is-plain-object.mjs`,
  `exports` with `import` to the `.mjs` and `require` to the `.js`,
  no `type`, no browser field, engines not set;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies
  (`rollup`) for the build;
- no `preinstall`, `install`, `postinstall`, `prepack` or `prepublishOnly`
  hook. The package has a `prepare` script (`npm run build`) and `build`
  scripts that run rollup. No build hook was run. The tag repository does
  not track `dist/`. The two generated runtime files
  (`dist/is-plain-object.js` and `dist/is-plain-object.mjs`) were copied
  byte-for-byte from the published `is-plain-object@5.1.0` npm tarball, so
  all 6 published package files are present in the vendor tree with their
  upstream hashes;
- the tag repository has 12 files; with the 2 generated published runtime
  files and provenance the vendor tree has 15 files, 11954 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-plain-object.js` is the separate browser-safe ESM adapter.
It exports the named and default `isPlainObject` function and provenance
metadata from `vendor/is-plain-object/dist/is-plain-object.mjs`, the published
ESM entry named by the package `exports` map. The adapter and the vendored
`.mjs` runtime are plain ESM, have no Node API, and have no browser dependency.
The adapter is browser-safe at source level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing modules check plain object shape locally; no shared helper has this
exact constructor and prototype check. **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-plain-object`, no `.git` travelled, and all 6 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional;
   the documented `prepare` and `build` scripts were not run. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isPlainObject` equals the raw vendored ESM export and
   the published CommonJS export on fixed and 400 seeded inputs. Proved by
   fixed and seeded tests.
4. **Plain-object predicate invariant:** `isPlainObject(value)` is true for
   plain objects (`{}`, `new Object()`, objects with no constructor,
   `Object.create(null)` and objects with an inherited plain prototype as the
   vendored code defines), and false for arrays, null, undefined, primitives,
   functions, dates, regexps, maps, sets, boxed primitives and class
   instances. Proved by fixed fixtures and 400 seeded parity inputs against
   raw vendor output plus the per-kind expected result.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-plain-object`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the published `.mjs`
   runtime; neither file uses `node:` imports, `require`, `process`, `Buffer`
   or `__dirname`; the package maps `import` to `.mjs`; docs state browser
   safety is source-level plus Node import with no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks plain objects from a temporary directory outside
   the repository under Node. Proved by the embedded test.
