# Absorb MIT ms for deterministic millisecond parsing and formatting (R-651)

## Verdict

Absorbed the whole `vercel/ms` MIT repository at tag `2.1.3`, commit
`1c6264b795492e8fdecbc82cb8802fcfbfc08d26`, into `vendor/ms`. This is the
newest published version fitting the allowed licence list. No speed target
applies to this row.

At pin time:

- `license.md` sha256
  `1662fae9b5314d11cf51284e2dcd1f006a354f7343f08712a730fcff9a359801`, MIT,
  copyright Vercel, Inc.;
- package name `ms`, version `2.1.3`, `license: MIT`, CommonJS
  `main: ./index`, no `type`, no `exports`, engines not set;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`lint`, `test` and `precommit` scripts only);
- the published `ms@2.1.3` npm tarball has 4 files (index.js, license.md,
  package.json, readme.md); all 4 match the pinned repository hashes. The
  whole repository has 9 files; with provenance the vendor tree has 10 files,
  83444 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/ms.js` is the separate adapter. It exports the
default and named `ms` function and provenance metadata from
`vendor/ms/index.js`. The vendored package is CommonJS with no browser build,
no browser field and no ESM export. The adapter therefore relies on Node's
CommonJS interop for ESM callers and is **Node-only**. Browser safety is not
claimed and no browser build or browser run was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing modules parse and format durations locally; no shared helper has
these exact short and long unit semantics. **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `ms`, no `.git` travelled, and all 4 published files match upstream
   hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `ms` equals the raw vendored export on fixed and 400
   seeded inputs. Proved by fixed and seeded tests.
4. **Duration parsing and formatting invariants:** valid unit strings parse
   to the numeric value times the fixed unit multiplier (ms 1, s 1000, m
   60000, h 3600000, d 86400000, w 604800000, y 31557600000) with optional
   sign, decimals, spaces and case-insensitive unit; a bare numeric string
   means milliseconds; strings over 100 characters or unmatched strings
   return `undefined`; finite numbers format short (`ms`, `s`, `m`, `h`, `d`)
   or long (`ms`, `second(s)`, `minute(s)`, `hour(s)`, `day(s)`) with rounding
   and plural threshold 1.5; empty strings, non-finite numbers and other types
   throw `Error`. Proved by fixed fixtures and 400 seeded parity inputs against
   raw vendor output plus the multiplier and format invariants.
5. **No-copy and separate wiring:** vendor files stay under `vendor/ms`, no
   production source imports the adapter, and `check-absorb` passes. Proved by
   the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter and vendor runtime are CommonJS interop
   only, with no ESM export in the vendor package, no browser build, and docs
   state Node-only and no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and parses and formats durations from a temporary directory
   outside the repository under Node. Proved by the embedded test.
