# Absorb MIT json5 for deterministic JSON5 config parsing (R-663)

## Verdict

Absorbed the whole `json5/json5` MIT repository at tag `v2.2.3`, commit
`c3a75242772a5026a49c4017a16d9b3543b62776`, into `vendor/json5`. This is the
newest published version fitting the allowed licence list. No speed target
applies to this row.

At pin time:

- `LICENSE.md` sha256
  `53e59feb13058722d977c699eb0407c7bce2f93c949b681bbd2ff31698535927`, MIT,
  copyright 2012-2018 Aseem Kishore and others;
- package name `json5`, version `2.2.3`, `license: MIT`, `main: lib/index.js`,
  engines node `>=6`;
- zero runtime dependencies, zero `peerDependencies`, zero
  `optionalDependencies`, no bundled dependencies; only devDependencies;
- no `preinstall`, `install`, `postinstall`, `prepare` or `prepack` hook;
  only publish-time `prepublishOnly`, `preversion` and `version` scripts plus
  dev test/build scripts;
- the whole repository has 39 files; with provenance the vendor tree has 40
  files, 326805 bytes;
- `main` is `lib/index.js` and exists in the repo; all repo-present published
  files match the npm pack hashes. Four generated `dist/*` files exist only in
  the npm pack and are not needed by the main entry, so they are not
  vendored;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and Node-only ESM boundary

`packages/avante-engine-sdk/src/json5.js` is the separate Node-only ESM
adapter. It exports default and named `json5`, named `parse` and `stringify`,
and provenance metadata from `vendor/json5/lib/index.js`. The vendored
runtime is CommonJS and uses `require`, so the adapter relies on Node CJS
interop. Browser safety is not claimed. **No browser run was made** and no
browser build was made. Proved by Node import, including from the embedded
mirror outside the repository.

## Call-site evaluation

Existing config readers already have their own JSON parsing path and do not
share a JSON5 parser. **0 existing production call sites were changed**, no
code was deleted, and nothing can be safely halved. No bug fix is claimed.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `json5`, no `.git` travelled, and every repo-present published file
   matches the npm pack hash. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, publish-only scripts only. Proved by the
   upstream-pin test.
3. **Adapter parity:** `parse` and `stringify` equal the raw vendor exports
   on fixed and 400 seeded inputs. Proved by fixed and seeded tests.
4. **JSON5 value invariants:** comments, single quotes, trailing commas,
   identifiers, hex numbers, `Infinity`, `NaN`, leading/trailing whitespace
   and multiline strings parse as specified; reviver and stringify replacer
   and space behave as documented; malformed input throws `SyntaxError`;
   adapter output deep-equals raw vendor output for every seeded case.
   Proved by fixed fixtures and 400 seeded parity inputs against raw vendor.
5. **No-copy and separate wiring:** vendor files stay under `vendor/json5`,
   no production source imports the adapter, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Node-only boundary:** the adapter imports the CommonJS vendor main; the
   vendor runtime uses `require`, is not browser-safe and no browser safety
   is claimed; docs state no browser run. Proved by the boundary test and
   docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and parses a JSON5 config from a temporary directory outside
   the repository under Node. Proved by the embedded test.
