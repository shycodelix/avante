# 0001 — connected apps: one registry, one shape, one recorded yes

Engine: `shycodelix/avante`, base `388a7d6`, code `db21c73`.
Patch: `0001-apps.patch` (text diff, no binaries).
Ledger rows: R-081 Gmail, R-082 Google Calendar, R-083 Google Drive,
R-084 Google Sheets, R-085 GitHub, R-086 Vercel, R-087 Slack, R-088 Notion,
R-089 Linear.

## What changed

- **One registry as data:** `registry/apps.json` holds 9 apps, 28 read tools and
  14 write tools. Each app has `id`, `name`, auth kind (`oauth`, `api_key`,
  `pat`), scopes, read tools, write tools and a connect command. Every write
  tool has `confirm: true`; validation rejects a missing or false flag.
- **One tool shape:** `list`, `read`, `write`. Success is
  `{ ok, app, tool, kind, data, untrusted, notices, meta }`; a refusal is
  `{ ok: false, app, tool, kind, error }`. Known failures never throw.
- **Reads and writes:** reads are allowed once connected. Every write needs a
  recorded yes bound to the exact arguments and preview; the yes is consumed
  before the request leaves. Changing the arguments refuses the old id and
  needs a fresh yes. "Send as is" is a clear yes; a vague phrase records
  nothing.
- **Own storage:** tokens live in `~/.avante/secrets/apps.json` (0600, outside
  the repo). The confirmation journal is append-only at
  `~/.avante/apps/confirmations.jsonl`. Drive downloads go to
  `~/.avante/apps/workspace/`.
- **Secrets and untrusted text:** every result, preview, phrase, error, status
  line and journal line is redacted for stored values and token shapes.
  `promptBlock()` shows only status, tools and connect commands. Read results
  carry `untrusted: true`; instruction-like text is reported in `notices` and
  `injection`, never followed.
- **Missing or expired token:** one plain line and the connect step, never a
  throw; an unconnected app never blocks the turn.
- **Rate limits:** a 429 (or 403 with remaining 0) backs off by `Retry-After`,
  says what is left, retries once, then returns a plain `rate_limited` error.
  Other errors do not retry.
- **Read-only for now:** Google Drive (4 read tools) and Vercel (4 read tools)
  have zero write tools in the registry.

## What needs the user's own sign-in

Every app. The engine has no browser OAuth flow and never asks for a password
or one-time code. The user signs in at the provider and pipes the OAuth token
or API key/PAT to `node scripts/ava-apps.mjs connect <app> --token-stdin` (or
names an env var with `--from-env NAME`). Docs list each provider, scopes and
where to create the token. Tokens are not refreshed automatically; an expired
token gives one line with the connect command.

## Standing rules

1. **Speed:** this is not speed work. There is no speed target, no timing
   claim and no before/after number.
2. **Delete what the change makes safe:** 6 text lines removed against 3 729
   added, from `git show --numstat db21c73` across 22 files (1 110 of the added
   lines are the `packages/avante-embedded/src` mirror of the two new SDK
   modules). No old app fetch or auth helper was safe to delete in this change:
   the existing GitHub helpers in other scripts have different callers and
   contracts, so they were left alone. Rule (b) is not met.
3. **Bugs fixed / property tests:** the new properties are in
   `scripts/test-ava-apps.mjs` and were run before the feature commit. No
   pre-existing bug was changed in this pass.
4. **Invariants touched and proof:**
   - **A write never happens without a recorded yes.** Property over all 14
     registered write tools: no yes → `needs_yes`, zero transport calls, exact
     preview and id; vague yes → still zero calls; clear yes → exactly one call;
     replay of the same yes → `already_used`, still one call. Changed arguments
     after a yes are refused.
   - **A secret never leaves the store.** Tokens never appear in registry,
     URLs, results, previews, journal, status or prompt; `redactValue`,
     `redactText`, `secretLeaks`, journal files and the `check` guard prove it.
     The secret store refuses a path under the repository and keeps mode 0600.
   - **An unconnected app never blocks a turn.** Every app's missing-token and
     expired-token paths return one plain `not_connected` / `token_expired`
     error with the connect command, never throw.
   - **Every registered app's read tools work with a fake transport.** All 28
     read tools run and each makes one transport call; PDF text extraction is
     checked through `googledrive:read_file`.
   - **Other people's text is data.** An instruction-like message in a read
     result sets `untrusted: true`, adds `injection` and `notices`, and causes
     no write request.
   - **A rate limit retries once and then fails plainly.** 429 with
     `Retry-After` and remaining count retries once; a second 429 returns
     `rate_limited` with remaining/reset; non-rate errors do not retry.
   - **The journal only appends.** The file-store test asserts the old prefix
     is unchanged after new events.

## Gates run here

- `node --test scripts/test-ava-apps.mjs`: **9/9 pass**.
- `npm run typecheck`: **pass** (tsc 0).
- `node scripts/check-avante.mjs`: **ok** (25 exports, 87 of 96 kB).
- `node scripts/build-embedded.mjs` and `node --test scripts/test-embedded.mjs`:
  **pass 4/4**.
- `node scripts/ava-apps.mjs check`: **pass** (9 apps, 0 events, store outside
  repo).
- `npm test`: all parts pass except `sdk`, which fails here because `cargo` is
  not installed and 17 Rust checks disappear from its golden file (447 against
  464). `node-a` initially failed on a stale SDK manifest after the new files;
  `npm run manifest` was run and `node-a` then passed 91/91. `cores` passed
  132/133 with 1 skipped.
- `eslint`: not available in this engine repo (no script, no config, no
  installed binary).
- `build:export`: not available in this engine repo (site-only script).

## How this was checked

`git apply --check` on a clean `388a7d6` worktree, then the focused app test
and the gates above. No live provider request was made; a real send/read needs
the user's sign-in and token.
