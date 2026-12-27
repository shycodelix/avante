# Absorb sindresorhus/pretty-ms 10.0.0 (pass 76, R-554)

- Repo: https://github.com/sindresorhus/pretty-ms
- Branch and pinned commit: `main` at commit `a0410bb189906b25000fc118ce06ba84c07971c6`
- Version and licence: `10.0.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/pretty-ms/` (13 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `pretty-ms`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 114 repos (102 whole-tree, 12 component-scoped); licences and notices are 163 entries.

## Call site

`packages/avante-engine-sdk/src/pretty-ms.js` is the adapter: `compactDuration(milliseconds)` calls the whole vendored `prettyMilliseconds(milliseconds, { compact: true, hideYear: true })`.

`packages/avante-engine-sdk/src/ai-cli.js` had hand-written unit template literals in `relativeAge()` (`${minutes}m`, `${hours}h`, `${Math.round(hours / 24)}d`). It now calls `compactDuration()` with the same rounded milliseconds for each unit. The boundary checks, rounding, clamping and `"now"` answer stay in `relativeAge()` and are unchanged. No speed target and no speed claim; this is a correctness-preserving replacement.

## Tests

`scripts/test-pretty-ms.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter equals raw `pretty-ms` on 400 seeded durations; checks the call site has no old unit templates and imports the adapter; and proves `relativeAge()` equals the old function on 1,200 seeded time pairs, 16 unit boundaries and non-finite inputs. Existing ai-cli tests still pass. Invariants: vendor tree stays whole and unmodified; compact duration output is identical for every tested duration; relative age output is unchanged for every tested instant pair; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add more lines than the local unit templates removed. It replaces the hand-written unit suffixes with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
