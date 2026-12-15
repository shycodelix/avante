# ava-artifacts

Part 10 of the Ava port: artifacts (doc, slides, sheet, dashboard, whiteboard,
design, image).

Base: `47d7521` (master after the FCC absorb). Code: `a44479a`. Ledger rows:
R-091 to R-097 in `5c1b9fd`.

```
git am --binary 0001/0001-artifacts.patch
```

`git apply --check` passes on a clean `47d7521`.

- `packages/avante-engine-sdk/src/artifacts.js` — pure shapes, ops, formulas,
  CSV/JSON, PDF/CSV/SVG/Markdown/JSON export, share HTML.
- `scripts/lib/artifact-store.mjs` — one folder per artifact, revision files,
  streamed writes with size caps, image copies, exports, shares, yes journal.
- `scripts/ava-artifacts.mjs` — CLI and check.
- `scripts/test-ava-artifacts.mjs` — 12 property tests.
- `tests/fixtures/artifacts/` — one small fixture per kind.
- `docs/ava-artifacts.md` — how to make, edit and share each kind.

Store: `~/.avante/artifacts/` (outside the repo). No paid library, no server,
no upload. Nothing old was safe to delete: there was no one-off Markdown, CSV
or export helper for artifacts to replace.
