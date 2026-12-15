# ava-apps

Part 9 of the Ava port: connected apps with one registry, one `list` / `read` /
`write` shape, the engine's own secret store and an append-only yes journal.

Base: `b6be3a9` (master before this part). Code: `db21c73`. Ledger rows:
R-081 to R-089 (one per app).

```
git apply patches/ava-apps/0001/0001-apps.patch
```

`0001-apps.patch` applies cleanly on a clean `b6be3a9`.

- `registry/apps.json` — 9 apps: Gmail, Google Calendar, Google Drive, Google
  Sheets, GitHub, Vercel, Slack, Notion, Linear. Auth kind, scopes, read tools,
  write tools and one `confirm: true` flag per write tool.
- `packages/avante-engine-sdk/src/apps.js` — registry validation, uniform tool
  result, yes lifecycle, redaction, untrusted-text scan, rate-limit retry.
- `packages/avante-engine-sdk/src/apps-providers.js` — provider request and
  response adapters and write previews for every tool.
- `scripts/ava-apps.mjs` — `status`, `list`, `connect`, `disconnect`, `run`,
  `yes`, `check`; writes without a yes exit 3 with the exact preview.
- `scripts/lib/app-secret-store.mjs` — `~/.avante/secrets/apps.json`, mode
  0600, directory 0700, refuses a path under the repository.
- `scripts/lib/app-journal.mjs` — `~/.avante/apps/confirmations.jsonl`
  (append-only) and `~/.avante/apps/workspace/`.
- `docs/ava-apps.md` — connect steps for every app, tool table, the yes flow,
  invariants, limits and what needs the user's own sign-in.
- `scripts/test-ava-apps.mjs` — 9 tests with a fake transport.
- `lib/avante/apps.js`, `types/apps.d.ts`, SDK exports, embedded copy and
  manifest follow the engine's existing package rules.
