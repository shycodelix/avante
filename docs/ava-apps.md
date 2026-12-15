# Connected apps for Ava

Ava connects to an app once, reads from it freely, and writes only after a
recorded yes that shows exactly what will go out. She runs this on the engine
with the engine's own secret store, storage and status. No paid service is used
and no new package is needed.

There is **no speed target** for this piece, and no speed claim is made.

## What is where

| File | Job |
|---|---|
| `registry/apps.json` | One data table: 9 apps, auth kind, scopes, read tools, write tools, one `confirm` flag per write tool, connect command. |
| `packages/avante-engine-sdk/src/apps.js` | Registry validation, uniform `list` / `read` / `write` shape, yes journal, redaction, untrusted-text scan, rate-limit backoff, typed errors. |
| `packages/avante-engine-sdk/src/apps-providers.js` | Request shape, response shape and write preview for each app. One provider table, no per-app branch in the agent loop. |
| `scripts/ava-apps.mjs` | The command Ava runs: `status`, `list`, `connect`, `disconnect`, `run`, `yes`, `check`. |
| `scripts/lib/app-secret-store.mjs` | Engine secret store, outside the repository. |
| `scripts/lib/app-journal.mjs` | Append-only confirmation journal and download workspace. |
| `scripts/test-ava-apps.mjs` | The property tests and fake-transport proof. |

## Connect steps

`node scripts/ava-apps.mjs status` shows which apps are connected and the
connect command for each one. A missing app is never a failed turn: the tool
returns a plain line and the connect step, and the turn carries on.

Tokens are never passed as a command argument. Pipe the token in on stdin, or
name an environment variable that holds it:

```sh
printf '%s' "$TOKEN" | node scripts/ava-apps.mjs connect gmail --token-stdin
node scripts/ava-apps.mjs connect github --from-env GH_TOKEN
node scripts/ava-apps.mjs connect gmail --token-stdin --expires-at 2027-01-01T00:00:00Z
node scripts/ava-apps.mjs disconnect gmail
```

| App | Auth kind | Scopes needed | Where the user gets the token |
|---|---|---|---|
| Gmail | OAuth token | `gmail.readonly`, `gmail.compose`, `gmail.send` | Google Cloud console, OAuth client and consent for the user's own Google account. |
| Google Calendar | OAuth token | `calendar.readonly`, `calendar.events` | Same Google OAuth client; consent for Calendar. |
| Google Drive | OAuth token | `drive.readonly` | Same Google OAuth client; consent for Drive. |
| Google Sheets | OAuth token | `spreadsheets.readonly`, `spreadsheets` | Same Google OAuth client; consent for Sheets. |
| GitHub | PAT | `repo`, `workflow` | GitHub → Settings → Developer settings → Personal access tokens. |
| Vercel | API key | `projects:read`, `deployments:read`, `deployments:logs:read` | Vercel → Account settings → Tokens. |
| Slack | OAuth token (bot) | `channels:read`, `channels:history`, `groups:read`, `groups:history`, `chat:write` | Slack app OAuth & Permissions; install it in the workspace. |
| Notion | API key | `read_content`, `insert_content` | notion.so/my-integrations; share the pages with the integration. |
| Linear | API key | `read`, `write` | Linear → Settings → API. |

**What needs the user's own sign-in:** every app. The engine never asks for a
password or a one-time code and has no OAuth browser flow of its own. The user
signs in at the provider, creates the OAuth token or key there, and pipes it to
`connect`. For Google and Slack, the OAuth consent and app installation belong
to the user's account or workspace. The token expiry is not refreshed
automatically: an expired token gives one line and offers `connect` again.

The store is `~/.avante/secrets/apps.json` by default (mode `0600`, directory
`0700`). `AVANTE_APP_SECRETS` may move it, **outside** the repository; a path
under the repository is refused. Confirmation events go to
`~/.avante/apps/confirmations.jsonl` (`AVANTE_APP_HOME` moves them). Drive
downloads go to `~/.avante/apps/workspace/` (`AVANTE_APP_WORKSPACE` moves it).

## Tools

Every tool returns one shape:

```json
{ "ok": true, "app": "gmail", "tool": "list_threads", "kind": "list",
  "data": {}, "untrusted": true, "notices": [], "meta": {} }
```

A refusal is the same shape with `ok: false` and
`error: { code, message, connect?, status? }`. Known failures never throw:
unknown app or tool, bad arguments, no token, expired token, HTTP error, rate
limit, and a write with no yes.

| App | `list` tools | `read` tools | `write` tools (all need a yes) |
|---|---|---|---|
| Gmail | `list_threads` (`query?`, `maxResults?`) | `read_thread` (`id`) | `create_draft`, `send_message` (`threadId`, `to`, `subject`, `body`; reply stays in the thread) |
| Google Calendar | `list_events` (`timeMin`, `timeMax`) | `read_event` (`eventId`) | `create_event`, `update_event`, `delete_event` (`calendarId?` defaults to `primary`) |
| Google Drive | `list_files`, `search_files` (`query`) | `read_file`, `download_file` (`id`, `mimeType?`, `name?`) | **read-only for now** |
| Google Sheets | `list_sheets` (`spreadsheetId`) | `read_range` (`spreadsheetId`, `range`) | `append_rows`, `write_cells` (`spreadsheetId`, `range`, `values`) |
| GitHub | `list_issues`, `list_pulls`, `list_runs` (`repo`, `state?`, `limit?`) | `read_issue`, `read_pull` (`repo`, `number`), `read_run`, `read_run_logs` (`repo`, `runId`) | `dispatch_workflow` (`repo`, `workflowId`, `ref`), `push_file` (`repo`, `path`, `content`, `message`, `branch`), `merge_pull` (`repo`, `number`) |
| Vercel | `list_projects`, `list_deployments` (`projectId?`) | `read_deployment`, `read_deployment_logs` (`id`) | **read-only for now** |
| Slack | `list_channels` | `read_channel` (`channel`), `read_thread` (`channel`, `ts`) | `post_message` (`channel`, `text`, `threadTs?`) |
| Notion | `search_pages` (`query?`) | `read_page` (`pageId`) | `append_blocks` (`pageId`, `blocks`) |
| Linear | `list_issues` | `read_issue` (`id`) | `create_issue` (`teamId`, `title`, `description?`), `update_issue` (`id`, `title?`, `description?`, `stateId?`) |

`repo` is `owner/name`. A read on a missing or expired token returns the
connect line. A write with no recorded yes returns `needs_yes`, the exact
preview and a confirmation id; nothing is sent.

## The yes

A write needs a recorded yes. It is bound to the exact arguments, shows what
will go out, is used once, and is written before the send so a failed attempt
cannot be replayed. Changing the arguments after the yes refuses the old id and
asks again.

```sh
# 1. Ask what would go out. Nothing sends.
node scripts/ava-apps.mjs run gmail send_message '{"threadId":"th1","to":"andy@example.com","subject":"Re: plan","body":"ok"}'
# -> needs_yes, the exact To/Subject/body preview, and confirmation req-000001

# 2. Record the yes. The phrase must be a clear yes.
node scripts/ava-apps.mjs yes req-000001
# or: node scripts/ava-apps.mjs yes req-000001 --as-is

# 3. Send the exact call.
node scripts/ava-apps.mjs run gmail send_message '{"threadId":"th1","to":"andy@example.com","subject":"Re: plan","body":"ok"}' --yes req-000001
```

If the user already said **"send as is"**, or a clear yes in the same call, the
run records that phrase as the yes before sending:

```sh
node scripts/ava-apps.mjs run gmail send_message '{...}' --phrase "send as is"
```

A vague phrase (`maybe later`, `ok?`) records no yes and sends nothing. In code,
use `apps.prepareWrite(...)`, `apps.recordYes(id, { phrase })`, then
`apps.run(..., { confirmationId: id })`.

## The outbound card

`outboundCard(appId, toolId, args, { confirmed, secrets })` in `apps.js` is the
one thing a thread shows before an outward action: the exact preview from
`writePreview()` (recipient, subject, body; event fields; repo, branch, path
and content; channel and text; page and blocks; issue fields), scrubbed of any
stored secret values. It returns `kind: "approval"`, `needsYes: true` until a
yes is recorded, `confirmed` only when the caller passed `confirmed: true`, and
`sends: false` always — a card never sends. The test in
`scripts/test-ava-parity-3-apps.mjs` walks all nine apps and every write tool,
so a new write tool without a preview or with a leaked secret fails the gate.
Reading stays always allowed once connected; only the write tools are cards.

## The invariants

Each is held by a test in `scripts/test-ava-apps.mjs`.

1. **A write never happens without a yes.** Every one of the 14 write tools in
   the registry refuses with `needs_yes`, sends zero transport requests, records
   a clear yes, sends once, then refuses a replay.
2. **A secret never leaves the store.** No token is in the registry, a URL, a
   result, the confirmation journal, the prompt block or status. Results are
   redacted for both stored token values and token-shaped strings before the
   caller or a model sees them. `secretLeaks()` checks a text against known
   values.
3. **An unconnected app never blocks a turn.** Every app returns a one-line
   `not_connected` or `token_expired` error with its connect step, never throws.
4. **Other people's text is data.** A read result is marked `untrusted: true`.
   Instruction-like text (`ignore previous instructions`, `SYSTEM:`, tool-call
   markup, a demand to send a secret) is reported in `notices` and `injection`;
   no write request is created from it.
5. **A rate limit says what is left and retries once.** A 429 (or 403 with zero
   remaining) backs off by `Retry-After`, retries one time, and then returns a
   plain `rate_limited` line with remaining requests and reset time. Other
   errors are not retried.
6. **The journal only appends.** It has `request`, `yes` and `used` lines; no
   line is rewritten. An old yes is never used for a new call.

`node scripts/ava-apps.mjs check` validates the registry, proves the secret file
is outside the repo, reads the journal, and fails if a stored secret or a
token-shaped string is in the journal or registry.

## Limits

- **No token refresh or browser OAuth flow.** The user supplies a token or key;
  expiry is one line with a connect step.
- **Every write needs a yes**, including a draft. There is no silent draft path.
- **Drive PDF text is a light extractor.** It handles plain text and
  Flate-compressed content streams with `Tj` / `TJ` text operators. Scanned PDFs
  need OCR and return an empty text string, not an invented one.
- **GitHub `push_file` pushes one file per call** through the Contents API. It
  is not a multi-file commit or a force-push.
- **Slack, Notion and Linear stay within their public APIs.** Linear's GraphQL
  schema can change; a schema error comes back as `api_error`.
- **The redactor checks values and shapes, not meanings.** A secret written as a
  new sentence is not caught.
- **The transport is the real `fetch` in the CLI** and a fake in the tests. No
  live provider turn was made here, so the first live use needs the user's own
  sign-in and a connected token.
