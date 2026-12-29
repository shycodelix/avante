# Absorb ISC npm/ini for deterministic INI parse and stringify (R-617)

## Verdict

Absorbed the whole `npm/ini` ISC repository at tag `v7.0.0`, commit
`847941ced4fb8465f0ccb383fd8b15c7e5aa09fc`, into `vendor/ini`. No speed target
applies to this row.

At pin time:

- `LICENSE` sha256
  `4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b`, ISC,
  copyright Isaac Z. Schlueter and Contributors;
- package name `ini`, version `7.0.0`, `license: ISC`, CommonJS main
  `lib/ini.js`, engine `^22.22.2 || ^24.15.0 || >=26.0.0` recorded but the
  runtime file uses only plain JavaScript;
- zero `dependencies`, zero `peerDependencies`, zero `optionalDependencies`,
  no bundled dependencies and no preinstall/install/postinstall/prepare hook;
  scripts are lint/test/template-oss only;
- published `ini@7.0.0` npm tarball has 4 runtime/package files and all 4
  hashes match the pinned repository files (LICENSE, README.md, package.json,
  lib/ini.js); the whole repo adds 35 other upstream files;
- `vendor/ini` has 40 files and 81627 bytes including provenance; `.git` is
  absent; no upstream file was edited; there are no nested runtime trees
  because the dependency set is empty.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/ini.js` is the separate Node-only adapter. It
loads `vendor/ini/lib/ini.js` through `createRequire`, exports `parse`,
`decode`, `stringify`, `encode`, `safe`, `unsafe`, the namespace and
provenance metadata. The runtime source uses no Node API and guards its
optional `process` read with `typeof process !== 'undefined'`, but the vendor
package is CommonJS. The adapter uses `node:module`, so no native browser ESM
safety claim is made. The embedded mirror includes the adapter and reachable
CommonJS vendor files.

## Call-site evaluation

No generic INI parser or INI file is used in production JavaScript scripts or
SDK source. `scripts/godot-ci-check.mjs` has special readers for `project.godot`
and `export_presets.cfg`, but they are not equivalent to `ini`:
`parseProjectGodot` extracts `config_version`, `[application]` fields and
`PackedStringArray("...")` values into a Godot report, while `ini.parse`
returns a nested null-prototype object and leaves `config/features` as the
raw `PackedStringArray("4.3")` string. `parseExportPresets` also reads
`[preset.N]` fields for a Godot export plan. Replacing those readers would
change behavior, so **0 existing production call sites were changed**, no
code was deleted, and no INI parsing logic is duplicated that can be safely
replaced. Nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the ISC licence hash matches, provenance and notices
   name `ini`, no `.git` travelled, and published files match upstream
   hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** ISC, zero runtime deps, zero peers/optional,
   no install/prepare hook, no bundled dependencies. Proved by the
   upstream-pin test.
3. **Adapter parity:** adapter functions equal the raw vendored CommonJS
   exports on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Parse/stringify invariants:** comments, blank lines, sections as nested
   objects, section-less globals, `key[]` arrays, quoting and escaped `;`/`#`
   match `ini`; parsed objects have a null prototype and do not pollute
   `Object.prototype`; stringify options `section`, `whitespace`, `align`,
   `sort`, `newline`, `platform` and `bracketedArray` keep upstream output;
   generated stringifies are deterministic, do not mutate input objects, and
   `parse(stringify(parse(text)))` equals `parse(text)`. Proved by fixed cases
   and 300 seeded configs.
5. **No-copy and separate wiring:** vendor files stay under `vendor/ini`, no
   production source imports the adapter or parses INI, and `check-absorb`
   passes. Proved by the call-site counterexample test and `check-absorb`.
6. **Node-only boundary and clean runtime source:** adapter uses
   `node:module`; vendor runtime source has no `require`, `node:` import or
   unguarded `process`; docs make no browser-safety claim. Proved by the
   source-boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor source and parses a config from a temporary directory outside the
   repository. Proved by the embedded test.
