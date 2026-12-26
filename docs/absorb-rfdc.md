# Absorb rfdc 1.4.1 (pass 67, R-539)

- Repo: https://github.com/davidmarkclements/rfdc
- Branch and pinned commit: `main` at commit `4336f6a3ddeb8473c040a7bee516604a8fabf16f`
- Version and licence: `1.4.1`, MIT (`LICENSE`, sha256 `1ce941682a96c7b898ecd125d0f2e22319758ea6f3adbf498a65d649b0f3f7dd`)
- Whole tree: `vendor/rfdc/` (17 files, 36493 bytes, including `AVANTE-PROVENANCE.md`), no runtime dependencies, no install/postinstall script, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `rfdc`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 108 repos (96 whole-tree, 12 component-scoped); licences and notices are 157 entries.

## Call site

`packages/avante-engine-sdk/src/rfdc.js` is the adapter. It imports the vendored `rfdc` and exposes `deepClone = rfdc()`.

Two hand-written JSON deep-clone helpers are deleted:

- `packages/avante-engine-sdk/src/artifacts.js` had `function clone(value) { return JSON.parse(JSON.stringify(value)); }`; all six call sites now use `deepClone(...)`.
- `packages/avante-engine-sdk/src/edl.js` had `function clonePlan(value) { if (value === null || value === undefined) return value; return JSON.parse(JSON.stringify(value)); }`; all snapshot and diff call sites now use `deepClone(...)`.

Artifact data and EDL plans are JSON-shaped data. `rfdc` returns a detached deep copy, keeps `null` and `undefined` inputs as they are at the EDL call sites, and keeps the plan/artifact data equal to the old clone for JSON-safe values. No speed target.

## Tests

`scripts/test-rfdc.mjs` checks the whole tree, licence, provenance, inventory and pinned hashes; proves the adapter equals direct vendored `rfdc` on 500 seeded JSON values and detaches nested references; checks both call sites import the adapter and have no old `clone`/`clonePlan` or `JSON.parse(JSON.stringify(...))` helpers; and checks old artifact/EDL clone cases. Invariants: vendor tree stays whole and unmodified; cloned artifact/EDL data shares no nested reference with its source; null/undefined plan inputs stay null/undefined; notices and licence entry match the registry.
