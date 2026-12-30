# Absorb MIT leven for deterministic text edit distance in reports (R-658)

## Verdict

Absorbed the whole `sindresorhus/leven` MIT repository at tag `v4.1.0`,
commit `235e7758c8ec95fc3a30ef32528ce1fa409c040a`, into `vendor/leven`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `leven`, version `4.1.0`, `license: MIT`, `type: module`,
  `exports: "./index.js"`, engines node `^12.20.0 || ^14.13.1 || >=16.0.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies for
  the test script;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook; scripts are only `test` and `bench`;
- all 5 published package files match the pinned repository hashes. The
  whole repository has 13 files; with provenance the vendor tree has 14
  files, 20568 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/leven.js` is the separate browser-safe ESM
adapter. It exports the default and named `leven` function, the named
`closestMatch` function and provenance metadata from
`vendor/leven/index.js`. The adapter and vendor runtime are plain ESM, have
no Node API and no browser dependency. Browser safety is source-level plus
Node import. **No browser run was made**, and no browser build was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing report and title matchers use local comparisons; no shared helper
has this exact bounded Levenshtein distance and closest-match behavior.
**0 existing production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `leven`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook. Proved by the upstream-pin test.
3. **Adapter parity:** `leven` and `closestMatch` equal the raw vendored
   exports on fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Edit-distance invariants:** distance is a non-negative integer; equal
   strings have distance 0; distance is symmetric; the triangle inequality
   holds for three strings; `maxDistance` caps the result at the smaller of
   the true distance and the cap; `closestMatch` returns an exact candidate
   when present, returns `undefined` for empty candidates or `maxDistance: 0`
   without an exact match, and otherwise returns a candidate whose distance
   is minimal and within `maxDistance`. Proved by fixed fixtures and 400
   seeded parity inputs against raw vendor output plus symmetry, identity,
   triangle and cap checks.
5. **No-copy and separate wiring:** vendor files stay under `vendor/leven`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer`
   or `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and measures edit distance from a temporary directory outside
   the repository under Node. Proved by the embedded test.
