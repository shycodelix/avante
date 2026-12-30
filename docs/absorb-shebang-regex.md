# Absorb MIT shebang-regex for deterministic shebang checks (R-646)

## Verdict

Absorbed the whole `sindresorhus/shebang-regex` MIT repository at tag `v4.0.0`,
commit `a2e85dfd79f7c6d45b2d63ba4989d245e5f8b64a`, into
`vendor/shebang-regex`. This is the newest published version fitting the
allowed licence list. No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `shebang-regex`, version `4.0.0`, `license: MIT`, `type: module`,
  `exports: ./index.js`, engines Node `^12.20.0 || ^14.13.1 || >=16.0.0`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `shebang-regex@4.0.0` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 14 files; with provenance the
  vendor tree has 15 files, 5110 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/shebang-regex.js` is the separate browser-safe
ESM adapter. It exports the default `shebangRegex` regular expression and
provenance metadata from `vendor/shebang-regex/index.js`. The module is plain
ESM with no Node API, so browser safety is proved by source inspection and
Node import. No browser build or browser run was made here.

## Call-site evaluation

Existing modules check shebang lines with local regexes or string prefixes; no
shared helper has this exact export shape. **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `shebang-regex`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the default `shebangRegex` is the raw vendored regular
   expression object and has the same `test`/`exec` results on fixed and 400
   seeded inputs. Proved by fixed and seeded tests.
4. **Shebang matching invariants:** the expression matches exactly when the
   input string starts with `#!`, captures the rest of the first line without
   the line terminator, stops at `\n`, `\r`, U+2028 or U+2029, has no global
   flag so repeated `test` calls are stateless, and captures an empty string
   for a bare `#!`. Proved by fixed cases and 400 seeded parity inputs against
   raw vendor output plus an independent anchored regex invariant.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/shebang-regex`, no production source imports the adapter, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Browser boundary:** adapter and vendor runtime are plain ESM with no Node
   API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and matches a shebang line from a temporary directory outside
   the repository. Proved by the embedded test.
