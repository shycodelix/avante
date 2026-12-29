# Absorb MIT strip-indent for deterministic indentation removal (R-636)

## Verdict

Absorbed the whole `sindresorhus/strip-indent` MIT repository at tag `v4.1.1`,
commit `102b553f9efaec1c2451cd9ac2385269768f1fed`, into `vendor/strip-indent`.
This is the newest published version fitting the allowed licence list. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `strip-indent`, version `4.1.1`, `license: MIT`,
  `type: module`, exports `./index.js`, engines Node `>=12`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `strip-indent@4.1.1` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 12 files; with provenance the
  vendor tree has 13 files, 8449 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/strip-indent.js` is the separate browser-safe
ESM adapter. It imports `vendor/strip-indent/index.js` and exports the default
`stripIndent` plus named `dedent` and provenance metadata. The module is plain
ESM with no Node API, so browser safety is proved by source inspection and Node
import. No browser build or browser run was made here.

## Call-site evaluation

No production JavaScript strips leading indentation or dedents template text
with these semantics. There is no equivalent helper to replace, so **0
existing production call sites were changed**, no code was deleted, and
nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `strip-indent`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** `stripIndent` and `dedent` equal the raw vendored
   exports on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Stripping invariants:** `stripIndent` removes only the minimum leading
   spaces/tabs shared by non-whitespace-only lines; whitespace-only lines do
   not lower the minimum and keep their relative text; strings without leading
   indentation or without any non-whitespace line return unchanged; mixed tabs
   and spaces at the minimum count as one character each; `dedent` first
   removes leading and trailing whitespace-only lines (LF, CRLF and mixed),
   then calls `stripIndent`, so internal blank lines stay and all-whitespace
   input returns `''`. Proved by fixed cases and 400 seeded inputs against raw
   vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/strip-indent`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and strips text from a temporary directory outside the
   repository. Proved by the embedded test.
