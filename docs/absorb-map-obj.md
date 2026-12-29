# Absorb MIT map-obj for deterministic object mapping (R-643)

## Verdict

Absorbed the whole `sindresorhus/map-obj` MIT repository at tag `v7.0.0`,
commit `a5977f73a2b933443d849a897481dcf072344f21`, into `vendor/map-obj`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `map-obj`, version `7.0.0`, `license: MIT`, `type: module`,
  exports types `./index.d.ts` and default `./index.js`, `sideEffects: false`,
  engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `map-obj@7.0.0` npm tarball has 5 files (index.js, index.d.ts,
  license, package.json, readme.md); all 5 match the pinned repository hashes.
  The whole repository has 14 files; with provenance the vendor tree has 15
  files, 33137 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/map-obj.js` is the separate browser-safe ESM
adapter. It exports the default `mapObject` function, the named `mapObjectSkip`
symbol and provenance metadata from `vendor/map-obj/index.js`. The module is
plain ESM with no Node API, so browser safety is proved by source inspection
and Node import. No browser build or browser run was made here.

## Call-site evaluation

Existing modules map objects with local loops and no shared helper has these
exact semantics. **0 existing production call sites were changed**, no code
was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `map-obj`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `mapObject` and `mapObjectSkip` equal the raw vendored
   exports on fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Mapping invariants:** each mapper call receives the original root input
   as its third argument; returning `mapObjectSkip` removes the key; invalid
   non-array mapper results and invalid inputs throw `TypeError`; the `target`
   option is filled and returned by identity; `deep` recurses nested objects
   and arrays while preserving shared array identity and circular references;
   `__proto__` keys are dropped and the output prototype stays
   `Object.prototype`. Proved by fixed cases and 400 seeded parity inputs
   against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under `vendor/map-obj`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and maps an object from a temporary directory outside the
   repository. Proved by the embedded test.
