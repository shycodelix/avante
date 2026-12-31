# Absorb MIT tinycolor2 1.4.2 for colour conversion and contrast (R-774)

## Verdict

Absorbed the whole `bgrins/TinyColor` MIT repository at tag `1.4.2`,
branch `master`, commit
`ff16c083d0598612cff9d1f98a3a06e8d9c82112`, into `vendor/tinycolor2`.
No speed target applies to this row.

At pin time:

- `LICENSE` sha256
  `c6cb470a9ba0a50d57611aeec1f31da609c5aefdbee8eac7f289bcb0e30625fa`,
  MIT, copyright Brian Grinstead;
- package name `tinycolor2`, version `1.4.2`, `license: MIT`;
- zero runtime, peer, optional or bundled dependencies; no install, prepare,
  prepack or prepublish hook; scripts are none;
- whole repository has 17 files; with provenance the vendor tree has 18 files,
  415131 bytes;
- all 16 published files (`.travis.yml`, `Gruntfile.js`, `LICENSE`, `README.md`, `bower.json`, `demo/demo.css`, `dist/tinycolor-min.js`, `docs/docco.css`, `docs/tinycolor.html`, `index.html`, `package.json`, `test/index.html`, `test/qunit.css`, `test/qunit.js`, `test/test.js`, `tinycolor.js`) match the pinned repository hashes;
- allowed licence list unchanged; MIT was already allowed.

## Separate adapter and browser-safe ESM boundary

`packages/avante-engine-sdk/src/tinycolor2.js` is the separate browser-safe
ESM adapter. It exports default and named `tinycolor` and provenance metadata from `vendor/tinycolor2/tinycolor.js`. The vendor source is pure CommonJS JavaScript
and has no Node API; it parses CSS colour strings, converts between colour spaces and computes WCAG contrast and readability.
Browser safety is source-level plus Node import. **No browser
run was made**, and no browser build was made. Proved by Node import,
including from the embedded mirror outside the repository.

## Call-site evaluation

Pass 28 (R-784) wired one existing production call site:
`packages/avante-engine-sdk/src/render.js` `luminance` and `contrastRatio`
(imports `./tinycolor2.js`). Before, only six-digit hex colours were parsed by
hand and all other input returned null. After, valid CSS colours such as
`red`, `#abc` and `rgb(255, 0, 0)` return the adapter luminance and readability
contrast; invalid values still return null. The hand-written channel helper,
hex regex, `hexRgb` import and contrast formula were deleted.
**2 existing production call sites were changed** in total, nothing can be
safely halved further. Pass 28 changed `render.js` (18 lines removed, 9 added),
a capability fix for valid non-six-digit colours, proved by the pass 28
fail-before/pass-after property test.

Pass 29 (R-785) wired the second call site:
`packages/avante-engine-sdk/src/captions.js` `frameContrastRatio` (imports
`./tinycolor2.js`). Before, a hand-written `luminance` helper computed the
WCAG channels for `[r,g,b]` arrays. After, `tinycolor.readability` takes the
same three channels and returns the WCAG contrast; out-of-range or fractional
channels are clamped and rounded like 8-bit colour (`[300, -10, 12.5]` becomes
`[255, 0, 13]`) where the old formula did not clamp. The hand-written
`luminance` helper and `frameContrastRatio` formula were deleted.
**1 of the 2 call sites was changed in pass 29**: 11 lines removed and 3 lines
added in `captions.js`; nothing can be safely halved further. Proved by the
pass 29 fail-before/pass-after property test. The separate hand-rolled
luminance in `video-brief.js` was left unchanged to keep the call site small.

## Invariants and proof

1. **Whole pinned part and licence:** every vendored file matches the
   registry manifest, the MIT licence hash matches, provenance and notices
   name `tinycolor2`, no `.git` travelled, and all 16 published files match
   upstream hashes. Proved by the vendor test and
   `scripts/test-vendor-provenance.mjs`.
2. **Clean dependency shape:** MIT, zero runtime deps, zero peers/optional,
   no install or prepare hook, none. Proved by the upstream-pin
   test.
3. **Adapter parity:** undefined
   and 400 seeded values. Proved by fixed and seeded tests.
4. **Colour parsing, conversion and contrast invariants:** the helper parses hex, rgb, hsl and named colours, expands shorthand hex, reports invalid strings as invalid black, converts rgb to hex and preserves alpha, computes WCAG relative luminance with the 0.03928 threshold and the 21:1 black-white contrast ratio, applies AA and AAA readability thresholds for small and large text, and returns the most readable candidate colour. Proved by fixed fixtures and 400 seeded colours against raw vendor and explicit hex, rgb, luminance and contrast models.
5. **No-copy and separate wiring:** vendor files stay under
   `vendor/tinycolor2`, the adapter is imported only by the recorded call sites
   in `packages/avante-engine-sdk/src/render.js` and
   `packages/avante-engine-sdk/src/captions.js`, and `check-absorb` passes.
   Proved by the call-site test and `check-absorb`.
6. **Browser-safe ESM boundary:** the adapter imports the pure CommonJS vendor
   file; neither uses `node:` imports, `require`, `process`, `Buffer` or
   `__dirname`; docs state browser safety is source-level plus Node import
   with no browser run. Proved by the boundary test and docs.
7. **Embedded mirror:** the embedded copy includes the adapter and reachable
   vendor files and checks colour conversion and WCAG contrast from a temporary directory outside
   the repository under Node. Proved by the embedded test.
