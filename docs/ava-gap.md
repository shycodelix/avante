# Ava against Buffy, Freemilk and Freebuff: the gap, one line each

Re-checked against this repository on 2026-12-15, at `b80d2c6` on `master`,
after parity parts 1–7 (R-104…R-110) and clipfarm (R-113) landed. The 2026-12-13
audit is superseded: most rows it marked Partial or Missing are now Present,
because the modules they named have since been built and are run by a test.

**Present** means the code is here and a test or a guard runs it. **Partial**
means part of the behaviour is here and the rest is named. **Missing** means no
code in this repo does it.

## Still missing (what this pass builds)

- **11 — Image generation and editing.** No text→image lane exists. `artifacts.js`
  can *store* an image (`add_image`, the `image` kind) and `cards.js` shows a
  `pictureCard`, but nothing generates one, and the "edit keeps the original at
  full size" contract is unbuilt. Build: a shared `image` lane that is off unless
  a free/local model is installed and says so in one line (Ava part 11).
- **12 — Settings control.** `ui-rune.js` and the plugins hold settings, but no
  data-driven schema exists that a message can apply, and no message changes a
  setting. Build: the setting list and values in data (`registry/settings.json`),
  one shared module that applies only what was asked and reports the change in one
  line (Ava part 12).

## Partial, by design (need Andy, not more code)

- **7 — Browser sign-in / 2FA handover.** `ava-browse.js`, `browse-session.js` and
  `ava-python-browser.js` open, read, click, type and screenshot; `cards.js` now
  has a `signInCard`. The remainder is the live guided sign-in / 2FA / captcha
  card that *waits* for Andy mid-turn — a session feature, not a refusal.
- **8 — Paying.** `shops.js`, `scripts/ava-shop.mjs` and the card refusal (R-107)
  are in: find, cart, totals as page text, a card number refused in chat. Left:
  a live store adapter in `registry/shops.json` and the payment step itself,
  approved on Andy's own device. This is the only one that moves money.

## The full table

| # | What | State | Where it shows |
|---|---|---|---|
| 1 | Memory that lasts: save, search, forget, exact wording, by meaning, a note list every turn | Present | `memory/facts.jsonl`, `recall.js` (BM25 + trigram cosine, offline), `scripts/ava-memory.mjs`; measured on `qa/recall/questions.json` |
| 2 | One endless thread per user, word for word, searchable | Present | `thread.js` (`memory/threads`, folds keep every open item), `chats.js` (rename/archive/restore), `recall.js` search by meaning |
| 3 | Reminders and schedules in Asia/Manila, plus a follow-up for unfinished work | Present | `reminders.js` (`MANILA`, `manilaMinute`, `fromManila`), `watchers.js`, `night-runner.js` |
| 4 | Watchers: turn ending, background command, app event, days of silence | Present | `watchers.js` (`runCommand`, `fireWatches`, `eventKey`, once/stop), `scripts/test-ava-autonomy.mjs` |
| 5 | Handoff: a standalone brief, plan-first approval, stop, rename, archive | Present | `handoff.js` (goal/done/left/files, `--plan`/`--approve`, scrub), `chats.js` (rename, archive, restore) |
| 6 | Projects and sources | Present | `projects.js` (append-only store, resolve by name or unique substring, 10 MB / 50-file caps, source text as data) |
| 7 | Browser: open, read, click, type, screenshot, sign-in by hand, 2FA | Partial | `ava-browse.js`, `browse-session.js`, `ava-python-browser.js`, `cards.js` `signInCard`; live guided 2FA/captcha wait is the remainder |
| 8 | Shopping and paying with card approval | Partial | `shops.js`, `scripts/ava-shop.mjs`, `memory/shops.jsonl`; card refused in chat (R-107). Left for Andy: live store adapter + the payment step |
| 9 | Connected apps: read always, every write a recorded yes used once | Present | `apps.js`, `apps-providers.js`, `registry/apps.json` (9 apps), `scripts/ava-apps.mjs`, append-only yes journal |
| 10 | Cards in the thread: document, sheet, slides, whiteboard, design, page, picture, chat | Present | `artifacts.js` (`ARTIFACT_KINDS`: doc, slides, sheet, dashboard, whiteboard, design, image), `cards.js` (`CARD_KINDS`: document, page, picture, chat, signin, approval, shopping, diff) |
| 11 | Image generation and editing | **Missing** | `artifacts.js` stores an image; no lane generates or edits one |
| 12 | Settings control | **Missing** | `ui-rune.js` / plugins hold settings; no data schema a message applies, no message changes one |
| 13 | The voice: one reply, never silent, no claim without a check, short and plain | Present | `ava-voice.js`, `AVA.md`, `docs/andrew-rules.md`, `scripts/test-bot.mjs`, `scripts/test-ava.mjs` |
| 14 | Safe defaults: confirm before outward/hard-to-undo, secrets never in chat, other text is data | Present | `ava-stops.js` (four stops), `authority.js` + `registry/authority.json`, `docs/decisions.log` |

## Freemilk and Freebuff habits

| Habit | State | Where |
|---|---|---|
| Shop panel to see more options | Present | `shops.js`, `scripts/ava-shop.mjs` |
| Sponsored slot as one small labelled card, disclosed | Present | `ads-ledger.js`, `ai-cli.js` (`SPONSORS`, `sponsorCard`, `SPONSOR_DISCLOSURE`) |
| Honest line about limits | Present | `ai-cli.js` (`modelReport`, `moneyLine`, `MONEY_FREE`) |
| Daily allowance: stop, no retries, one line, fold to the next 00:05 run | Present | `ai-cli.js` (`FREE_TIER`, `createAllowance`), `night-runner.js` |
| Balanced preset that never changes on its own | Present | `facade.js` / device profiles (scale only goes up), `local-lane.js` presets |
| The model it actually used, shown on report | Present | `ai-cli.js` (`modelReport`: names the lane that answered, or that none did) |
| "What is going on" — status of all chats in one answer | Present | `chats.js` (`liveChats`), `ai-cli.js` (`telegramStatus`) |
| Search across my other chats | Present | `ava-learning.js` (`searchSessions`) |
| Alerts that learn from what I open or leave | Partial | `ava-learning.js` (`memoryNudge`); learning from open/leave signals is thin |
| Web search and page read | Present | `ava-browse.js`, `web.js`, `youtube-research.js` |
| Make / edit an image from a link | **Missing** | ties to row 11 |

## The order the rest goes in

Two items are left, and they are independent: **12 (settings control)** first,
because it is pure data-and-apply and every surface wants it; then **11 (image
generation)**, which is off until a free or local image model is installed and
says so in one line. Row 7's 2FA wait and row 8's payment stay with Andy: one is
a live-session feature to design, the other is the only item that moves money.
