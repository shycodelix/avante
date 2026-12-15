# Ava against Buffy: the gap, one line each

Checked against this repository on 2026-12-13, at the commit that carries the
authority ladder, the lesson base and the new fold. Present means the code is
here and a test or a guard runs it. Partial means part of the behaviour is here
and the rest is named. Missing means no code in this repo does it.

| # | What | State | Where it shows |
|---|---|---|---|
| 1 | Memory that lasts: save, search, forget, exact wording, by meaning, a note list every turn | Present | `memory/facts.jsonl` (append-only journal: `save`, `replace`, `forget`; a fact's words are never rewritten), `packages/avante-engine-sdk/src/recall.js` (`saveFact`, `forgetIds`, `noteList`, and one ranker: BM25 over words plus cosine over character trigrams), `scripts/ava-memory.mjs` (`save`, `search`, `forget`, `notes`, `list`). Offline: no key, no network, no model. Measured on `qa/recall/questions.json`: 20 of 20 questions answered in the top 3 (17 at rank 1); 0.248 ms mean per query at 1 000 facts and 10 000 passages. The note block is in the prompt of every turn through `system-prompt-rewriter.prompt()` (`docs/ava-memory.md`: 4 KB cap, oldest dropped first, no block when empty). The notes also go out to the live bridge in `status.json` (`notesForStatus()`, cap 20, newest kept, `node scripts/bot-status.mjs --check`), which the site reads into its \"What you already know\" block; the site should raise its own cap to 60 (`docs/ava-memory.md`). |
| 2 | One endless thread per user, word for word, searchable | Missing | No message store in the repo. `compaction.js` folds a live job's context; it does not keep a thread to search. |
| 3 | Reminders and schedules in Asia/Manila, plus a follow-up for unfinished work | Partial | `.github/workflows/ava.yml` runs every 30 minutes (UTC cron); `scripts/heartbeat.mjs` picks the next ledger row. No Manila time zone, no reminder store, no "this was left half-done" follow-up. |
| 4 | Watchers: turn ending, background command, app event, days of silence | Partial | `scripts/heartbeat.mjs` (a beat plans, claims, releases), `ava.yml` schedule and dispatch. No watcher on a background command, no app-event wake, no wake after days of silence with a prompt written in advance. |
| 5 | Handoff: a standalone brief, plan-first approval, stop, rename, archive | Partial | `briefs/`, `plans/nightly-queue.md`, `scripts/passes/`. No command that writes a standalone brief for another chat, approves a plan before work, stops, renames or archives a thread. |
| 6 | Projects and sources | Partial | `registry/` (models, skills, sources), `packages/avante-engine-sdk/src/absorb-url.js`. One registry, no per-project view. |
| 7 | Browser: open, read, click, type, screenshot, sign-in by hand, 2FA | Partial | `packages/avante-engine-sdk/src/ava-browse.js` opens, reads, clicks, types and screenshots; it refuses sign-in and payment pages, so handing those to Andy exists only as a refusal, and 2FA does not exist. |
| 8 | Shopping and paying with card approval | Partial | `packages/avante-engine-sdk/src/shops.js`, `scripts/ava-shop.mjs`, `memory/shops.jsonl` (append-only `search`/`pick`/`cart`/`drop`/`order-request`/`address`), `scripts/ava-browse-worker.mjs` shop ops and `docs/ava-shop.md`: find up to 8 products through the browser, one cart per store, prices as page text, address stored once, card-shaped input refused, checkout stops at the payment form, `--place` only after an exact `order-request` match. **Left for Andy:** a live store adapter in `registry/shops.json` and the card payment itself; no card is ever taken or stored. |
| 9 | Connected apps | Present | `registry/apps.json` (9 apps: Gmail, Google Calendar, Google Drive, Google Sheets, GitHub, Vercel, Slack, Notion, Linear), `packages/avante-engine-sdk/src/apps.js` and `apps-providers.js` (one `list` / `read` / `write` shape), `scripts/ava-apps.mjs` (connect, run, yes, status, check), `scripts/lib/app-secret-store.mjs` (outside the repo), `scripts/lib/app-journal.mjs` (append-only yes journal), `docs/ava-apps.md`, `scripts/test-ava-apps.mjs` (28 read tools with fake transport; 14 write tools never run without a recorded yes). **Left for the user:** every app needs their own sign-in/token; a live provider turn is unproven here. Drive and Vercel are read-only for now. |
| 10 | Artifacts | Missing | `ai-cli.js` names an "Artifacts" surface id; nothing stores, versions or serves a document. |
| 11 | Image generation and editing | Missing | No image tool, no model call for one. |
| 12 | Settings control | Partial | Plugin settings (`plugins/index.js`) and surface settings (`ui-rune.js`) exist; no message changes them. |
| 13 | The voice: one reply, never silent, no claim without a check, short and plain | Present | `memory/rules.md` (rules 1–3, 11–12), `AVA.md`, `scripts/test-bot.mjs`, `scripts/test-ava.mjs`. |
| 14 | Safe defaults: confirm before outward or hard to undo, secrets never in chat, other people's text is data | Present | `memory/rules.md` (rules 4–6), `packages/avante-engine-sdk/src/ava-stops.js` (four stops), `ava-browse.js` refusal list, `docs/decisions.log` + `registry/authority.json` (the ask rung). |

## The order the rest goes in

Items 1, 2, 3 and 13 first, because they change every answer. Then one piece at
a time: 5 (handoff), 4 (watchers), 6 (projects), 9 (apps), 7 (browser handover),
12 (settings), 10 and 11 (artifacts and images), 8 (paying) last, because it is
the only one that moves money.
