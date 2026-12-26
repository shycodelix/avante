# Absorb pretty-bytes 7.2.0 (pass 98, R-532)

- Repo: https://github.com/sindresorhus/pretty-bytes
- Branch and pinned commit: `main` at `a35ed21bb4169c0bf40942ffa2987a06b8cd2854`
- Version and licence: `7.2.0`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/pretty-bytes/` (13 upstream files plus `AVANTE-PROVENANCE.md`, 14 files, 78494 bytes), no runtime dependencies, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `pretty-bytes`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`.

## Call site

`scripts/lib/pretty-bytes.mjs` is the small adapter. It imports the vendored `prettyBytes` and formats byte counts with binary units. `scripts/check-wasm-budget.mjs` and `scripts/optimize-wasm.mjs` both import `formatBytes`; the duplicate hand-written `kb = bytes => Math.round((bytes / 1024) * 10) / 10` helpers are deleted.

The old helper rounded values below 1 KiB up to `1 kB` (1023 bytes printed `1 kB`) and printed every larger size in `kB` (1048576 bytes printed `1024 kB`). The adapter reports `1023 B` and `1 MiB` instead.

## Tests

`scripts/test-pretty-bytes.mjs` checks the whole tree and licence/provenance hashes, proves the adapter equals `prettyBytes(bytes, { binary: true })` on 1200 seeded inputs, proves the fail-before/pass-after display cases, and checks both call sites use the adapter with no old helper. Invariants: byte counts stay non-negative and finite; every formatted value carries B, KiB, MiB or a larger binary unit; both scripts share one formatter. No speed target. No clipfarm push.
