# Absorb MIT is-git-url for deterministic git-URL checks in config and report inputs (R-718)

## Verdict

Absorbed the whole `jonschlinkert/is-git-url` MIT repository at tag `1.0.0`,
branch `master`, commit
`396965ffabf2f46656c8af4c47bef1d69f09292e`, into `vendor/is-git-url`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e`,
  MIT, copyright Jon Schlinkert;
- package name `is-git-url`, version `1.0.0`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare
  or prepublish hook; scripts are only the dev test scripts;
- whole repository has 11 files; with provenance the vendor tree has 12 files,
  14751 bytes;
- all 4 published files (`LICENSE`, `README.md`, `index.js`, `package.json`)
  match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/is-git-url.js` is the separate browser-safe
ESM adapter. It exports default and named `isGitUrl` and provenance metadata
from `vendor/is-git-url/index.js`. The vendor source is pure CommonJS
JavaScript with no Node API; it returns a regex test result, so a prefix is
accepted when the string ends with a valid `.git` suffix or allowed fragment.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Existing config and report code does not share a git-URL check.
**0 existing
production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `is-git-url`, no `.git` travelled, and all 4 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, only dev test scripts. Proved by the
   upstream-pin test.
3. **Adapter parity:** `isGitUrl` equals the raw vendor export on fixed
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Git-URL predicate invariants:** `git://`, `http://`, `https://`,
   `ssh://` and `git@host:` forms ending in `.git`, with an optional trailing
   slash or allowed `#` fragment, return `true`; a disallowed `#` fragment,
   a plain web URL without `.git`, trailing text after the suffix, and
   non-matching values return `false`; results are boolean and repeatable;
   inputs are not mutated. Proved by fixed fixtures and 400 seeded parity
   inputs against raw vendor and an explicit tag predicate.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/is-git-url`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CJS vendor
   index; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks numbers from a temporary directory outside the
   repository under Node. Proved by the embedded test.
