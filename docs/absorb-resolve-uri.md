# Absorb MIT resolve-uri for URI reference resolution (R-607)

## Verdict

Absorbed the whole `jridgewell/resolve-uri` MIT repository at tag `v3.1.3`,
commit `74c25446288322038f23f3d0aa4cc7252f50ce0a` (2026-11-12), into
`vendor/resolve-uri`, with the published `v3.1.3` `dist/` build from the same
release because the tagged source is TypeScript and the repository ignores
`dist/`. No speed target applies to this row.

At pin time:

- `LICENSE` sha256 `b8778b155bfde5a28b023a558753c0fa058a52bb9de35c343c250be1bbcdedab`;
- package name `@jridgewell/resolve-uri`, version `3.1.3`, MIT;
- zero runtime `dependencies`, no `peerDependencies`, no `optionalDependencies`;
- only `devDependencies` (build/test tools), and no `preinstall`, `install`,
  `postinstall` or `prepare` hook (`prepublishOnly` only);
- ESM export `./dist/resolve-uri.mjs`; the vendored folder has 27 upstream
  repository files plus 5 published `dist` files and `AVANTE-PROVENANCE.md`,
  for 33 files and 2485543 bytes. `.git` is absent.

The tagged tree has no runtime JS file; the TypeScript source builds the
published ESM file. The registry note and this document record the added
`dist/` build from the same `v3.1.3` release. No upstream file was edited.

## Separate adapter

`packages/avante-engine-sdk/src/resolve-uri.js` is the separate adapter. It
imports `vendor/resolve-uri/dist/resolve-uri.mjs`, re-exports `resolveUri` and
keeps provenance metadata. No vendor file is copied into MIT source.

## Call-site evaluation

The repository has no existing hand-written URI reference resolver that
duplicates this function. Existing URL code is native `new URL(...)` for
absolute URL parsing/validation or `new URL(relative, import.meta.url)`, plus
`joinUrl` from the already separate `url-join` adapter. Native URL is not
equivalent to `resolve-uri`: for example `resolveUri("example", "base/file")`
returns `base/example`, while `new URL("example", "base/file")` throws.
Replacing those native or join paths would change their behavior and is out of
scope. Therefore **0 existing production call sites were changed**; the
adapter is wired as a separate module for future proved equivalent use, and no
existing stable JSON/EDL or URL behavior changed.

## Invariants and proof

1. **Whole pinned part:** every vendored file matches the registry manifest,
   licence hash matches, provenance and notices list resolve-uri, and the
   whole upstream source/test tree plus published dist is present. Proved by
   the vendor test and `scripts/test-vendor-provenance.mjs`.
2. **Clean upstream shape:** ESM export, zero runtime deps/peers, no install
   hooks. Proved by the upstream-pin test.
3. **Documented behavior:** every README example table row and all 13 upstream
   IPv6 cases return the upstream expected result. Proved by the behavior test.
4. **Resolution invariants:** over 500 seeded absolute-base cases, relative,
   absolute-path, query and hash inputs produce normalized absolute results
   with no `/./` or `/../` segment, and re-resolving the absolute result
   against another base is idempotent. Proved by the property test.
5. **Browser safety:** the restricted browser-style SDK and embedded module
   graphs contain no `process`, `require` or `fetch` and resolve the same cases
   as Node. Proved by the two child tests.
6. **No duplicated call site changed:** only the adapter imports the vendor
   path; `new URL` and `joinUrl` paths stay unchanged, with the relative-base
   counterexample proving native URL is not equivalent. Proved by the
   source/behavior test.

## Deletions and lines

No production lines were deleted. The adapter adds 14 lines; the vendor tree,
test and docs add the rest; `scripts/vendor-agents.mjs` adds 17 lines for the
published-file preservation fix and its test adds one case. Nothing could be safely halved because this row
adds a separate whole part and the evaluation found no duplicated resolver to
remove.

## Scope and exclusions

One vendor integration bug fix was made: `vendorRepo` now preserves files
pinned in the existing manifest when the upstream git tree omits them (the
`dist/` build here), so automatic re-vendoring keeps the 33-file manifest
instead of dropping the five published files. `scripts/test-resolve-uri.mjs`
covers this with a fail-before/pass-after property test over 16 synthetic
published files. No paid tools, new authority, consumer pin dispatch, Kanda
row, protected row or PR was touched. No speed target.
