# Absorb MIT path-key for deterministic PATH key selection (R-647)

## Verdict

Absorbed the whole `sindresorhus/path-key` MIT repository at tag `v4.0.0`,
commit `d5ad08865acad539d2d64655f14987a7ad764451`, into `vendor/path-key`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `path-key`, version `4.0.0`, `license: MIT`, `type: module`,
  `exports: ./index.js`, engines Node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `path-key@4.0.0` npm tarball has 5 files (index.js, index.d.ts,
  license, package.json, readme.md); all 5 match the pinned repository hashes.
  The whole repository has 14 files; with provenance the vendor tree has 15
  files, 6340 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/path-key.js` is the separate ESM adapter. It
exports the default `pathKey` function and provenance metadata from
`vendor/path-key/index.js`. Explicit `env` and `platform` options are pure
data, but omitted options read Node's `process.env` and `process.platform`
globals. The adapter is therefore **Node-only** for its default behavior.
Browser safety is not claimed and no browser build or browser run was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing modules select PATH variable names locally; no shared helper has
this exact reverse-key Windows lookup. **0 existing production call sites were
changed**, no code was deleted, and nothing can be safely halved. No bug fix is
claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `path-key`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `pathKey` equals the raw vendored export on fixed and
   400 seeded inputs. Proved by fixed and seeded tests.
4. **PATH key selection invariants:** every non-`win32` platform returns
   exactly `PATH`; on `win32`, keys are scanned in reverse insertion order and
   the first key whose uppercase form is `PATH` is returned; with no such key
   the fallback is `Path`; a custom `env` or `platform` never mutates the
   caller's object; default calls still return a key whose uppercase form is
   `PATH`. Proved by fixed fixtures and 400 seeded parity inputs against raw
   vendor output plus the independent reverse-scan invariant.
5. **No-copy and separate wiring:** vendor files stay under `vendor/path-key`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Node-only boundary:** default behavior reads Node's `process` globals;
   docs state Node-only and no browser run. Proved by the boundary test and
   docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and selects PATH keys from a temporary directory outside the
   repository under Node. Proved by the embedded test.
