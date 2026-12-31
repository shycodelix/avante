# Absorb MIT is-stream for deterministic stream checks (R-648)

## Verdict

Absorbed the whole `sindresorhus/is-stream` MIT repository at tag `v4.0.1`,
commit `0868e196b222faa5e4b58c86c5bc6c480a94a966`, into `vendor/is-stream`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `is-stream`, version `4.0.1`, `license: MIT`, `type: module`,
  exports types `./index.d.ts` and default `./index.js`, `sideEffects: false`,
  engines Node `>=18`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `is-stream@4.0.1` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 13 files; with provenance the
  vendor tree has 14 files, 17892 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/is-stream.js` is the separate browser-safe ESM
adapter (18 lines). It exports the named functions `isStream`,
`isWritableStream`, `isReadableStream`, `isDuplexStream` and
`isTransformStream`, plus provenance metadata, from `vendor/is-stream/index.js`. The module is plain ESM with no
Node API, so browser safety is proved by source inspection and Node import. Its
input checks are structural and work on plain objects as well as Node streams.
No browser build or browser run was made here.

## Call-site evaluation

Existing modules check stream shape locally; no shared helper has these exact
five predicates and `checkOpen` option. **0 existing production call sites were
changed**, no code was deleted, and nothing can be safely halved. No bug fix is
claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-stream`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** all five functions equal the raw vendored exports on
   fixed Node streams and 400 seeded structural inputs. Proved by fixed and
   seeded tests.
4. **Stream shape invariants:** `isStream` is false for null, undefined and
   primitives, and true only for a non-null object with a `pipe` function that
   is open (`writable` or `readable` truthy) or has neither flag defined, or
   when `checkOpen` is false. `isWritableStream` and `isReadableStream` imply
   `isStream` and require the matching boolean flags, object-mode boolean,
   `destroy` function and `destroyed` boolean; `isDuplexStream` equals the
   conjunction of writable and readable; `isTransformStream` equals duplex
   plus a `_transform` function. Proved by fixed fixtures and 400 seeded
   parity inputs against raw vendor output plus independent predicate formulas.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-stream`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter and vendor runtime are plain ESM with no Node
   API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks plain and Node stream objects from a temporary
   directory outside the repository. Proved by the embedded test.
