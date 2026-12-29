# Absorb MIT filenamify for deterministic cross-platform filename sanitization (R-619)

## Verdict

Absorbed the whole `sindresorhus/filenamify` MIT repository at tag `v7.0.3`,
commit `2036ef0f9030294b836499d93cdc6be6e952e84f`, into `vendor/filenamify`,
with its nested `filename-reserved-regex` runtime dependency under
`vendor/filenamify/node_modules/filename-reserved-regex/`. No speed target
applies to this row.

At pin time:

- filenamify `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`, MIT,
  copyright Sindre Sorhus;
- package name `filenamify`, version `7.0.3`, `license: MIT`, `type: module`,
  exports `.` to `index.js` and `./browser` to `filenamify.js`, engines
  `>=20`;
- `dependencies`: `filename-reserved-regex ^4.0.1`; zero
  `peerDependencies`, zero `optionalDependencies`, no bundled dependencies,
  no preinstall/install/postinstall/prepare hook (only `test: xo && ava`);
- published `filenamify@7.0.3` npm tarball has 9 runtime/package files and all
  9 hashes match the pinned repository files; the whole repo has 16 files;
- nested `filename-reserved-regex 4.1.0` at commit
  `46487991020fc94ba03ac908b90306a539247bad`, MIT, `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`,
  `type: module`, exports default `./index.js`, zero runtime deps/peers/optional
  and no install/prepare hook; this is the newest version satisfying
  `^4.0.1` and the allowed MIT list; published 5 files match repo hashes;
  whole repo has 12 files;
- `vendor/filenamify` has 29 files and 38921 bytes including provenance and
  the nested tree; `.git` is absent; no upstream file was edited. The existing
  allowed licence list was kept as is; no BlueOak-1.0.0 entry was added.

## Separate adapter and browser boundary

`packages/avante-engine-sdk/src/filenamify.js` is the separate adapter. It
imports the vendor browser entry `vendor/filenamify/filenamify.js` directly and
exports the default `filenamify` function plus provenance metadata. The adapter
graph is plain ESM with no Node API: `filenamify.js` uses only JavaScript
built-ins (`Intl.Segmenter`, `String.normalize`) and the nested
`filename-reserved-regex` index is plain ESM regex source. Browser safety is
proved for this conversion adapter. The whole repo also contains
`filenamify-path.js`, which imports `node:path`; the adapter deliberately does
not import or wire that path helper, so no claim is made for it. No browser
build or browser run was made here; the proof is source-level plus Node import
of the same browser entry.

## Call-site evaluation

No hand-written filename sanitizer in production JS is equivalent to
filenamify. `scripts/lib/artifact-store.mjs` has an internal `safeName` that
keeps only `[A-Za-z0-9._-]` and uses `-` for other characters, while
`filenamify` uses `!` by default, keeps Unicode, trims trailing dots/spaces
and handles Windows reserved names. Counterexamples:

- `safeName("foo:bar")` gives `foo-bar`, while `filenamify("foo:bar")` gives
  `foo!bar`;
- `safeName("con.txt")` gives `con.txt`, while `filenamify("con.txt")` gives
  `con!.txt`;
- `safeName("café.txt")` gives `caf-.txt`, while `filenamify("café.txt")`
  keeps `café.txt`.

`scripts/godot-ci-check.mjs` `exportArtifactName` makes a lowercase hyphen
slug, which is also not equivalent. Replacing either would change existing
artifact and export names, so **0 existing production call sites were
changed**, no code was deleted, and no filename sanitization logic is
duplicated that can be safely replaced. Nothing can be safely halved. The
existing `artifact-store.mjs` `safeName` formula is left unchanged.

## Invariants and proof

1. **Whole pinned part and nested tree:** every vendored file matches the
   registry manifest, filenamify and nested filename-reserved-regex MIT licence
   hashes match, provenance and notices name both packages, no `.git`
   travelled, and published files match upstream hashes. Proved by the vendor
   test and `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, exact `filename-reserved-regex ^4.0.1`
   edge pinned to newest allowed MIT 4.1.0, zero peers/optional, no install or
   prepare hooks. Proved by the upstream-pin test.
3. **Adapter parity:** adapter function equals the raw vendored browser entry
   on fixed and seeded inputs. Proved by fixed and seeded tests.
4. **Sanitization invariants:** adapter output matches upstream for reserved
   characters, repeated reserved characters, relative paths `.`/`..`,
   control/format characters (zero-width joiner kept), Unicode NFC and
   whitespace normalization, trailing dots/spaces, Windows reserved names,
   replacement validation, `maxLength` with extension and grapheme budgets,
   and non-string rejection; seeded outputs are deterministic, idempotent, do
   not mutate input options, contain no reserved characters or path
   separators, and have no trailing dots or spaces. Proved by fixed cases and
   200 seeded inputs.
5. **No-copy and separate wiring:** vendor files stay under `vendor/filenamify`,
   no production source imports the adapter or sanitizes with it, and
   `check-absorb` passes. Proved by the call-site counterexample test and
   `check-absorb`.
6. **Browser boundary:** adapter, `filenamify.js` and nested
   `filename-reserved-regex` source contain no Node API; `filenamify-path.js`
   needs `node:path` but is not imported by the adapter; docs state the proof
   level and no browser run. Proved by the source-boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor/nested ESM files and sanitizes names from a temporary directory
   outside the repository. Proved by the embedded test.
