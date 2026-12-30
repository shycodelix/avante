# Absorb MIT is-docker for deterministic container environment checks (R-649)

## Verdict

Absorbed the whole `sindresorhus/is-docker` MIT repository at tag `v4.0.0`,
commit `59379f14b6dda26a0167fce55d80bf546857f92d`, into `vendor/is-docker`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `is-docker`, version `4.0.0`, `license: MIT`, `type: module`,
  `bin: ./cli.js`, exports types `./index.d.ts` and default `./index.js`,
  `sideEffects: false`, engines Node `>=20`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `is-docker@4.0.0` npm tarball has 6 files (index.js,
  index.d.ts, cli.js, license, package.json, readme.md); all 6 match the
  pinned repository hashes. The whole repository has 13 files; with provenance
  the vendor tree has 14 files, 7356 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only boundary

`packages/avante-engine-sdk/src/is-docker.js` is the separate Node-only ESM
adapter. It exports the default and named `isDocker` function and provenance
metadata from `vendor/is-docker/index.js`. The vendored runtime imports
`node:fs` and reads Linux marker files (`/.dockerenv`, `/proc/self/cgroup`,
`/proc/self/mountinfo`), and the published `cli.js` uses `node:process`.
Browser safety is not claimed and no browser build or browser run was made.
Proved by Node import, including from the embedded mirror outside the
repository.

## Call-site evaluation

Existing modules detect containers locally; no shared helper has this exact
three-marker cached check. **0 existing production call sites were changed**,
no code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-docker`, no `.git` travelled, and all 6 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `isDocker` is the raw vendored function and returns the
   same boolean as the raw export on this process; repeated calls return the
   same result. Proved by the adapter test.
4. **Docker detection invariants:** the result is true exactly when
   `/.dockerenv` exists, or `/proc/self/cgroup` reads text containing
   `docker`, or `/proc/self/mountinfo` reads text containing
   `/docker/containers/`; missing files throw and count as false; markers are
   checked in that order with short-circuiting; the first result is cached for
   the module lifetime so later calls perform no further file reads. Proved by
   4 fixed synthetic filesystem scenarios and 400 seeded synthetic scenarios
   against the exact vendored module with an injected `node:fs` hook, plus
   call counters.
5. **No-copy and separate wiring:** vendor files stay under `vendor/is-docker`,
   no production source imports the adapter, and `check-absorb` passes. Proved
   by the call-site test and `check-absorb`.
6. **Node-only boundary:** adapter and vendor runtime import `node:fs`; docs
   state Node-only and no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks the boolean result from a temporary directory
   outside the repository under Node. Proved by the embedded test.
