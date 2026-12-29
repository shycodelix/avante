# Absorb MIT mime for deterministic MIME type lookup (R-612)

## Verdict

Absorbed the whole `broofa/mime` MIT repository at tag `v4.1.2`, commit
`f2e2240c96e64ea60dcbfb9cff54aeda24126b2b`, into `vendor/mime`. The upstream
git tree omits `dist/` because prepack builds it from the pinned TypeScript
source. The published `mime@4.1.2` npm tarball adds 12 `dist/` files; its other
10 files have identical sha256 hashes to the pinned repository files. Those 12
published files are kept unchanged in `vendor/mime/dist/`. No speed target
applies to this row.

At pin time:

- `LICENSE` sha256
  `68e28d2ab9d180b8fc3d93fac0cc3e5275e4d19a23ab3dcf5458cf4e31e2233b`;
- package name `mime`, version `4.1.2`, `license: MIT`, `type: module`;
- zero runtime `dependencies`, no `peerDependencies`, no
  `optionalDependencies`;
- only `devDependencies` for lint/build/test tools; no `preinstall`,
  `install`, `postinstall` or `prepare` hook;
- ESM entry `dist/src/index.js`, Node engine `>=16`;
- the vendored folder has 31 upstream repository files, 12 published `dist/`
  files and `AVANTE-PROVENANCE.md`, for 44 files and 334545 bytes. `.git` is
  absent.

No upstream file was edited. The registry entry is component-scoped because
it pins the whole repository plus the published build output.

## Separate adapter

`packages/avante-engine-sdk/src/mime.js` is the separate adapter. It imports
`vendor/mime/dist/src/index.js` and re-exports the frozen built-in `mime`
instance plus provenance metadata. No vendor file is copied into MIT source.
The runtime graph (`dist/src/index.js`, `Mime.js`, `dist/types/standard.js`,
`dist/types/other.js`) has no Node-only API and runs in a restricted VM graph
without `process`, `require` or `fetch`. The embedded mirror includes the
adapter and reachable vendored runtime files.

## Call-site evaluation

Two scripts (`scripts/bench-runner.mjs` and `scripts/capture-sandbox.mjs`)
carry the same hand-written four-entry `TYPES` map for local Chromium static
serving:

`{ ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css" }`

with `application/octet-stream` fallback. `mime.getType` agrees for `.json`,
`.js` and `.css`, but is not equivalent for the whole map:

- `.html`: old map returns `text/html; charset=utf-8`; mime returns
  `text/html` (no charset parameter).
- unknown extensions such as `.png`: old map falls back to
  `application/octet-stream`; mime returns `image/png`.

Replacing the map would change HTTP response headers. Other production checks
test `mimeType` strings from API responses or compare fixed media types; they
do not perform extension lookup. Therefore **0 existing production call sites
were changed**, no code was deleted, and no MIME lookup is duplicated in
production source that can be safely replaced. Nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part:** every vendored file matches the registry manifest,
   licence hash matches, provenance and notices list mime, and the upstream
   repository tree plus published dist files are present. Proved by the
   vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** MIT, zero runtime deps, no peers/optional deps, no
   install hooks. Proved by the upstream-pin test.
3. **Adapter parity:** adapter methods equal the raw vendored ESM instance on
   fixed and seeded inputs. Proved by fixed and seeded parity tests.
4. **Lookup invariants:** `getType` returns a type string or `null`;
   `getExtension(getType(path))` is non-null for known extensions;
   `getAllExtensions(type)` contains the extension; unknown and dotless paths
   return `null`; the built-in instance is frozen and `define` throws. Proved
   by fixed cases and 300 seeded filename cases.
5. **No-copy and separate wiring:** vendor files stay under `vendor/mime`, no
   production source imports the adapter or a duplicate MIME expert, and
   `check-absorb` passes. Proved by the call-site test and `check-absorb`.
6. **Embedded mirror:** the embedded copy includes the adapter and runtime
   files and answers from a temporary directory outside the repository. Proved
   by the embedded test.
