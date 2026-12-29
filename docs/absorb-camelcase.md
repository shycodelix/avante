# Absorb MIT camelcase for deterministic identifier casing (R-631)

## Verdict

Absorbed the whole `sindresorhus/camelcase` MIT repository at tag `v10.0.1`,
commit `78cb275991c513b7fc824a4ba8f6a99de021df57`, into `vendor/camelcase`.
No speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `camelcase`, version `10.0.1`, `license: MIT`, `type: module`,
  exports `./index.js`, engines Node `>=22`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; no build, prepare or install
  hook (`test` script only);
- the published `camelcase@10.0.1` npm tarball has 5 files (index.js,
  index.d.ts, license, package.json, readme.md); all 5 match the pinned
  repository hashes. The whole repository has 13 files; with provenance the
  vendor tree has 14 files, 80994 bytes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/camelcase.js` is the separate browser-safe ESM
adapter. It imports `vendor/camelcase/index.js` and exports `camelCase` plus
provenance metadata. The module is plain ESM with no Node API and uses the
Unicode `v` regular-expression flag (`engines.node >=22`), so browser safety
is proved by source inspection and Node import. No browser build or browser
run was made here.

## Call-site evaluation

Production code validates `snake_case` tool IDs and `kebab-case` plugin names,
but has no separator-to-camelCase conversion helper. Those validators reject
input and are not the same operation, so **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved. No bug
fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `camelcase`, no `.git` travelled, and all 5 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no build/prepare/install hook. Proved by the upstream-pin test.
3. **Adapter parity:** the adapter equals the raw vendored default export on
   fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Casing invariants:** separators (` `, `-`, `.`, `_`) collapse and
   capitalize the next identifier; leading `_` and `$` stay; empty or
   separator-only input returns `''` or the leading prefix; an array input
   trims, drops empty elements and joins with `-`; `pascalCase` uppercases the
   first letter; `preserveConsecutiveUppercase` keeps runs like `XML`;
   `capitalizeAfterNumber: false` keeps case after digits and letters after
   numbers keep their original case; `locale: false` uses locale-independent
   case mapping; Unicode letters and combining marks stay attached; non-string
   and non-array input throws TypeError. Proved by fixed cases and 400 seeded
   inputs against raw vendor output.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/camelcase`, no production source imports the adapter or converts
   identifiers, and `check-absorb` passes. Proved by the call-site test and
   `check-absorb`.
6. **Browser boundary:** adapter, runtime and docs state plain ESM with no
   Node API, source-level proof plus Node import, no browser run. Proved by the
   boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and converts a name from a temporary directory outside the
   repository. Proved by the embedded test.
