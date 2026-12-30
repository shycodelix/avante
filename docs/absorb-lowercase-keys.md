# Absorb MIT lowercase-keys for deterministic lowercase config keys (R-660)

## Verdict

Absorbed the whole `sindresorhus/lowercase-keys` MIT repository at tag
`v4.0.1`, commit `ad1f8f14777d2f27d516005d62f88e918eb656e5`, into
`vendor/lowercase-keys`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `lowercase-keys`, version `4.0.1`, `license: MIT`,
  `type: module`, exports `index.js` with types, engines node `>=20`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies
  `ava`, `tsd` and `xo`;
- no `preinstall`, `install`, `postinstall`, `prepare`, `prepack` or
  `prepublishOnly` hook; only script is `test`;
- all 5 published package files match the pinned repository hashes. The
  whole repository has 13 files; with provenance the vendor tree has 14
  files, 9750 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/lowercase-keys.js` is the separate
browser-safe ESM adapter. It exports the default and named `lowercaseKeys`
function and provenance metadata from `vendor/lowercase-keys/index.js`. The
adapter and vendor runtime are plain ESM, have no Node API and no browser
dependency. Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config readers already expect specific key spellings and do not
share a lowercase-key copy with conflict callback behavior. **0 existing
production call sites were changed**, no code was deleted, and nothing can
be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `lowercase-keys`, no `.git` travelled, and all 5 published files
   match upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook. Proved by the upstream-pin test.
3. **Adapter parity:** `lowercaseKeys` equals the raw vendor export on fixed
   and 400 seeded inputs. Proved by fixed and seeded tests.
4. **Key and conflict invariants:** every result key equals the lowercase of
   an input key; result key order and values equal raw vendor output; on
   duplicate lowercase keys the last value wins by default and `onConflict`
   receives `{key, newValue, existingValue}` with the documented order;
   non-object and null inputs throw `TypeError`; a `__proto__` key becomes an
   own data property without changing the result prototype. Proved by fixed
   fixtures and 400 seeded parity inputs against raw vendor output plus
   lowercase, order, conflict, error and prototype checks.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/lowercase-keys`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure ESM vendor
   index; neither file uses `node:` imports, `require`, `process`, `Buffer`
   or `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and lowercases keys from a temporary directory outside the
   repository under Node. Proved by the embedded test.
