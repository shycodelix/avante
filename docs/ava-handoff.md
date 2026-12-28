# Handoff: a brief for an agent that knows nothing

Ava's work lives in `memory/threads/<chat>.jsonl`, a fold and a prompt. A new chat
knows none of it. A handoff is one plain Markdown file a fresh agent can read and
start from.

## The document

`memory/handoffs/<chat>-<stamp>.md`, built from the journal, `ROADMAP_LEDGER.md`
and the trusted local status snapshot from `scripts/bot-status.mjs`'s
`collect(root)` (public `status.json` carries only build metadata). **No model
is asked.** The sections:

- **Goal** — the text you gave, or one line that says no goal was given.
- **What is done** — the newest ledger rows marked `[x]`, each with its commit, time and tool.
- **What is left** — the `[ ]` rows in ledger order, numbered.
- **The files that matter** — the files those rows name, one each.
- **Open question** — only when the local status snapshot has an open task with a `next`.
- **The thread so far** — the last 12 turns, oldest first, each cut to 300
  characters with a trailing `…`.
- **Done looks like** and **Leave alone** — so the new agent knows when to stop
  and what not to touch.

A missing part says so in the file. `--check` is the gate: it fails on a missing
section, an empty list, a missing title or a token-shaped string left in.

## Plan, then yes

```
node scripts/ava-handoff.mjs --plan main --goal "ship part 5"
node scripts/ava-handoff.mjs --approve main-20261214T093607
```

`--plan` writes `<id>.plan.md` with the goal and the ordered list of what is left,
and stops. The full document is only written by `--approve <id>`. A plan alone
leaves no full handoff on disk; a test proves it.

## Secrets

Every line goes through `scrub()` before it is written: GitHub tokens, `sk-` keys,
Slack tokens, JWTs, AWS keys, `NAME=value` secrets and `token: value` pairs become
`[redacted]`, and the count is printed. A bare 40-character hex string is
**kept**, because that is a commit id and a brief without commits is useless.

## The commands

```
node scripts/ava-handoff.mjs --make <chat> [--goal "…"] [--out path]
node scripts/ava-handoff.mjs --check [path]      no path: newest per chat
node scripts/ava-handoff.mjs --list
node scripts/ava-handoff.mjs --prune --keep 5    newest 5 per chat, prints what went
node scripts/ava-handoff.mjs "/handoff <goal>"   the Telegram text
```

`/handoff` writes the document and replies with the path and the first line of the
goal. **No file is sent over Telegram in this pass.**

`node scripts/ava-handoff.mjs --check` is in the guards chain, so a broken handoff
format cannot land.

## The chat store

`memory/chats.jsonl`, append-only, one line per event: `chat`, `rename`, `archive`,
`restore`. No line is rewritten.

```
node scripts/ava-chat.mjs --rename main "the Ava port"
node scripts/ava-chat.mjs --archive main
node scripts/ava-chat.mjs --restore main
node scripts/ava-chat.mjs --list [--all]
```

An archived chat is out of `--list` unless `--all`, and its journal is still on
disk and still readable. Archiving hides a chat; it does not delete a word.

## Handoff between workspots

`packages/avante-engine-sdk/src/workspots.js` is the machine handoff for one
piece of work. The whole plan lives in one plain Markdown file under
`memory/workspots/` and carries the goal, the pieces in order, where each piece
lives (its workspot and path) and the state in each row: `[ ]` todo, `[~]` underway, `[!]` blocked,
and `[x]` done. Legacy todo/done rows still work.
`buildWorkspotPlan()` writes it; `parseWorkspotPlan()` reads it back;
`handoffPiece()` assigns a piece to another workspot and marks it doing without
touching the other rows; `pieceCompletionWake()` marks a finished piece done
and prepares a result message. Failed, stopped or asking pieces are blocked;
missing or unknown outcomes are rejected without rewriting the file. The CLI
`complete <plan> <id> <outcome>` records an explicit result locally. `next`
reports the first unresolved piece as next, underway or blocked: it never
skips an unresolved dependency. `handoff` records an assignment, not a launch
or a push notification; restarting the CLI only reads the saved plan.

If a handed-off piece asks a question, `answerPieceQuestion()` answers from what
is known (`known` can be a map or a list of `{ key, answer, source }`). It asks
the user **only** for their own decisions, by category: money, taste, sign-in
or secrets. An unknown question that is not one of those gets the safe default
(“keep the smallest reversible default and record it”) instead of interrupting
the person. This is the counterpart of the chat handoff above: the Markdown
brief is for a fresh agent to read, the workspot plan is a live checklist that
survives the handoff and prepares the local completion message. No background worker is started.

## Private run continuity contract (R470, local prototype)

`scripts/lib/private-run-store.mjs` is a local Linux fixture adapter, not an
authenticated service, deployed worker or public SDK API. It requires Node
22.13+ and its built-in SQLite module; unsupported capability is unavailable,
never a fallback to memory, another host or a paid model. Run the synthetic
proof with `node --test scripts/test-ava-private-runs.mjs`.

- A trusted caller must already have authenticated the owner and authorized the
  exact project ID and scope. Every call takes that caller context separately
  from the request. The fixture's immutable `inspect` and `verify` scope labels
  grant neither OS execution nor publication. The local project-name search,
  workspot Markdown and receipt IDs are not authorization. Revoked grants also
  deny replay; another owner, project or run cannot read or mutate the record.
- `submit` atomically stores a private intent, its hash and normalized approved
  scope with a unique owner/project/request key and the first revision event.
  Intent uses validated UTF-8 bytes, not SQLite TEXT, so embedded NUL and
  multilingual text survive Node22 reads unchanged. The unshipped older fixture
  schema is refused rather than migrated; use a fresh synthetic directory.
  A repeat of the same intent and scope returns the canonical current run;
  reusing a key for different content conflicts. No network or external side
  effect is performed. Reconnect with `status` and bounded `replay` from the
  last seen revision; private `intent` is a separate authorized read.
- The local state is queued, leased, cancelled, succeeded or failed. A lease
  denotes a recorded claim, **not** an executing worker. Claim/renew/record/
  finish use revision compare-and-swap and an opaque lease token plus fencing
  number; expiry at the deadline is invalid and takeover increases the fence.
  Any authorized mutation's observed clock is persisted even if the operation
  is rejected, guarding against revival after an observed expiry and rollback.
  This assumes a trusted local clock and cannot detect an unobserved clock jump
  or establish a distributed time authority. A valid cancel is terminal and
  retryable at an earlier revision; future revisions conflict. A failed or
  uncertain operation is never automatically retried; reconnect to inspect
  committed events. Synthetic success requires an actual recorded artifact
  belonging to that run and current fence, not an accepted dispatch.
- Private artifact and preview bytes (1 byte to 1 MiB) live in the same SQLite
  store under opaque IDs; there are no filesystem paths, URL grants, share links
  or arbitrary inputs to a worker. Status and events carry only scoped metadata,
  never the intent, idempotency key, token or artifact contents. This does not
  authorize publishing that metadata either.
- The trusted setup supplies an existing owner-only directory outside the
  checkout. The fixed database and existing SQLite sidecars must be regular,
  owner-only single-link files. SQLite transactions use a bounded lock wait and
  full synchronous durability. Directory checks assume a stable private local
  filesystem; they are not an OS sandbox, protection against same-UID races,
  encryption at rest, replicated durability, a backup or a remote access gate.
  Only synthetic fixtures have been exercised.

R390/R421 receipt isolation and the R423/R460/R461 hosted dispatch/schedule
holds are unchanged. There is no actual authentication or cloud storage,
worker execution, consumer/UI rollout, external notification, paid inference
or public GitHub payload from this contract. Proving private hosted storage,
worker acceptance and an authorized transport is a separate prerequisite before
R471 or any actual cloud handoff. Do not enable those paths based on this proof.

## Numbers

The thread is read from the end, like the prompt: at 10 000 turns the handoff is
built in **0.044 ms**, against **6.212 ms** to split every line and parse it —
**142.7× faster**. The 100× rule is met for the read a handoff needs.

## The real limits

- **Two handoffs in the same second overwrite each other.** The file name carries
  the Manila minute down to the second, so a second `--make` inside that second
  writes the same path. One handoff a second is the limit; a test does not cover a
  clock that goes backwards.
- **The scrub sees shapes, not meanings.** A secret written as a sentence — "the
  bot password is hunter two" — is not redacted. Nothing in this repo can know
  that. Do not paste a secret into a chat.
- **`--approve` trusts the plan id.** Anyone who can run the CLI can approve any
  plan file; the yes is the command, not a signature.
- **The chat store is one file with one writer.** It is read, one line is added
  and the whole text is written back, so two writers in the same millisecond can
  lose a line. The heartbeat's `concurrency: 1` is the guard.
- **A handoff is only as good as the ledger.** Rows with a vague item or no proof
  give a vague brief; the document never invents the missing words.

## Run continuity and device handoff view (R471, local/offline only)

`packages/avante-engine-sdk/src/run-continuity.js` is the pure, browser-safe
view a UI shows over the R470 local run store metadata. It is shipped in the
SDK and the embedded mirror; engine-only change, so no consumer pin changes.

- `continuityPlace({ platform, store })` answers `local` (Linux store ready),
  `offline` (store missing) or `unsupported` (other platform). No input selects
  a cloud place, even when a caller passes `cloudVerified: true`.
- `continuityView({ place, run, events })` returns a frozen view. Offline and
  unsupported views carry no run, no cancel and no reconnect. A local view says
  on this device only, `cloud: false`, `continuesElsewhere: false`, offers
  `cancel` only for a `queued` or `leased` run with the exact revision, and a
  read-only `reconnect` with `submit: false`.
- `reconnectRead({ seenRevision, run, events })` replays events after the last
  seen revision. It never submits, so two clients reading one project/run keep
  one canonical run id. A seen revision ahead of the record conflicts.
- `terminalNotice({ runId, projectId, event })` and `noticeOnce(seen, notice)`
  emit at most one minimized notice per run/event: key, title, run id, project
  id, revision, state and `local: true`. No intent, request id, lease token or
  artifact bytes. A `finished` notice needs a succeeded or failed state.
- `previewProvenance(events)` labels the last recorded preview `local-fixture`,
  `hosted: false`, `shareLink: false`. There is no hosted or shared preview.
- `routeScope({ scope })` keeps local as the default. A `remote` selection still
  routes local and says verified cloud is absent. Paid lanes and model fallback
  are always false; an unknown scope is rejected.

Proof: `node --test scripts/test-run-continuity.mjs` runs pure property tests
and, on Linux, a real two-handle SQLite fixture: one run, read-only reconnect,
cancel visible on both clients, one deduplicated notice, cross-owner denial and
a local-only preview. Synthetic local proof only: there is still no verified
private hosted storage, worker acceptance, authorized transport, real push
notification, external preview or consumer rollout. That prerequisite from R470
stays blocked on Andy.
