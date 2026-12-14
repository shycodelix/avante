# ava-projects

Part 13 of the Ava port: projects and sources, so Ava stops guessing what the work
lives in.

Base: `41fabd0` (handoff). Code: `21af25e`. Ledger row: R-078.

```
git am 0001/0001-projects.patch
```

`git apply --check` passes on a clean `41fabd0`.

- `packages/avante-engine-sdk/src/projects.js` — the store, the resolver, the
  source caps, the prompt block and the two text commands.
- `packages/avante-engine-sdk/src/store.js` — `appendLine`, `oneLine` and
  `replayLines`, shared by `chats.js` and `projects.js`.
- `scripts/ava-projects.mjs` — add, rename, archive, restore, list, show, check.
- `scripts/ava-sources.mjs` — add, list, remove, check (bytes and sha256).
- `docs/ava-projects.md` — the design, the numbers and the real limits.
