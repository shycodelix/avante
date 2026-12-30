# Absorb MIT kind-of for deterministic value type checks in config and reports (R-664)

## Verdict

Absorbed the whole `jonschlinkert/kind-of` MIT repository at tag `6.0.3`,
commit `abab085d65f7ee978011da8f135291892fcd97db`, into
`vendor/kind-of`. This is the newest published version fitting the allowed
licence list. No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150`, MIT,
  copyright 2014-2017 Jon Schlinkert;
- package name `kind-of`, version `6.0.3`, `license: MIT`, `main: index.js`,
  engines node `>=0.10.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies;
- no `preinstall`, `install`, `postinstall`, `prepare` or `prepack` hook;
  only a publish-time `prepublish` browserify script plus dev `test` mocha
  script;
- the whole repository has 46 files; with provenance the vendor tree has 47
  files, 55959 bytes;
- `main` is `index.js` and exists in the repo; all 5 published package files
  (`CHANGELOG.md`, `LICENSE`, `README.md`, `index.js`, `package.json`) match
  upstream hashes. The repo's checked-in `browser.js` is present in the whole
  tree but is not the main entry and no browser build was made;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only ESM boundary

`packages/avante-engine-sdk/src/kind-of.js` is the separate Node-only ESM
adapter. It exports default and named `kindOf` and provenance metadata from
`vendor/kind-of/index.js`. The vendored runtime is CommonJS, so the adapter
relies on Node CJS interop. Browser safety is not claimed. **No browser run was made** and no browser build was made. Proved by Node import, including
from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code has its own checks and does not share a
native type classifier. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `kind-of`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, publish-only prepublish script only. Proved by
   the upstream-pin test.
3. **Adapter parity:** `kindOf` equals the raw vendor export on fixed and 400
   seeded inputs. Proved by fixed and seeded tests.
4. **Native type invariants:** `undefined`, `null`, boolean, string, number,
   symbol, function, generator function, array, Buffer, arguments, date,
   error, regexp, promise, map, set, weak map, weak set, typed arrays,
   generator object and iterator objects return their documented kind names;
   every result is a nonempty lowercase string and equals raw vendor output
   for every seeded case. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under `vendor/kind-of`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** the adapter imports the CommonJS vendor main; the
   vendor runtime uses `module.exports` and is not browser-safe, no browser
   safety is claimed, and docs state no browser run. Proved by the boundary
   test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and classifies values from a temporary directory outside the
   repository under Node. Proved by the embedded test.
