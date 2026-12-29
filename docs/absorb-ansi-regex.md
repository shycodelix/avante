# Absorb MIT ansi-regex for deterministic ANSI escape matching (R-611)

## Verdict

Absorbed the whole `chalk/ansi-regex` MIT repository at tag `v6.6.0`, commit
`7e21a3e137887b61c7f4148992c220548577ba3a`, into `vendor/ansi-regex`. The
published `6.6.0` npm tarball has the same 5 runtime/package files with
identical hashes and no extra files, so no extra published copy is needed. No
speed target applies to this row.

At pin time:

- `license` sha256
  `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`;
- package name `ansi-regex`, version `6.6.0`, `license: MIT`;
- zero runtime `dependencies`, no `peerDependencies`, no
  `optionalDependencies`;
- only `devDependencies` for test/lint tools; no `preinstall`, `install`,
  `postinstall` or `prepare` hook;
- ESM export `./index.js`, browser-safe source with no Node built-ins;
- the vendored folder has 16 upstream repository files and
  `AVANTE-PROVENANCE.md`, for 17 files and 60331 bytes. `.git` is absent.

No upstream file was edited.

## Separate adapter

`packages/avante-engine-sdk/src/ansi-regex.js` is the separate adapter. It
imports `vendor/ansi-regex/index.js`, re-exports `ansiRegex` as default and
named export, and records provenance metadata. No vendor file is copied into
MIT source. Both the adapter and vendor module stay free of `process`,
`require` and `fetch`; the adapter is browser-safe and included in the embedded
mirror.

## Call-site evaluation

The repository has no existing hand-written ANSI escape matcher or stripper in
`scripts/` or `packages/avante-engine-sdk/src/`. Terminal output paths do not
import an ANSI regex adapter. An SGR-only pattern such as
`/\x1b\[[0-9;]*m/g` is not equivalent to `ansi-regex`: it does not match an
OSC 8 hyperlink (`\x1b]8;;https://example.com\x07`), C1 CSI (`\u009b31m`) or
other control-string sequences that `ansi-regex` matches. Replacing any
such check would change behavior. Therefore **0 existing production call sites
were changed**, no code was deleted, and nothing can be safely halved.

## Invariants and proof

1. **Whole pinned part:** every vendored file matches the registry manifest,
   licence hash matches, provenance and notices list ansi-regex, and the
   upstream repository tree is present. Published npm files were verified
   identical to the tag at claim time. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** MIT, zero runtime deps, no peers/optional deps, no
   install hooks, ESM default export. Proved by the upstream-pin test.
3. **Exact matching output:** the adapter handles SGR, 256/truecolor, OSC 8
   hyperlinks, OSC termination, C1 CSI and related escapes; default is global
   and `{onlyFirst: true}` is non-global. Proved by fixed cases and seeded
   sequence/text properties.
4. **Stripping preserves visible text:** for seeded mixed strings, replacing
   with `ansiRegex()` returns exactly the original plain text segments and
   consumes every generated escape sequence. Proved by the seeded property
   test.
5. **Browser safety:** a restricted `vm.SourceTextModule` graph loads the
   adapter and vendor file without `process`, `require`, `fetch` or bare
   imports and answers correctly; the embedded copy also imports from outside
   the repository. Proved by the browser-safety test and the embedded test.
6. **No-copy and separate wiring:** vendor files stay under
   `vendor/ansi-regex`, no production path imports the adapter or a duplicate
   ANSI matcher, and `check-absorb` passes. Proved by the call-site test and
   `check-absorb`.
