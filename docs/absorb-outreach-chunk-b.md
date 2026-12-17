# Absorb: outreach and pipeline, chunk B (links 78–85)

Chunk B of the growth-repo absorb list: outreach and pipeline repositories
(CRM and email) in `registry/absorb-ledger.json`. Chunk A was creator discovery
and analytics (links 71–77, `e800bcd2`). Chunk C (pitch decks and proposals)
stays queued. Licence gate first; whole vendor trees only with their own
permissive licence; no vendor code in Avante's MIT source.

## Ledger and vendor result

| Link | Repo | Pinned commit | Licence at commit | Result |
| ---: | --- | --- | --- | --- |
| 78 | `twentyhq/twenty` | `4f55eabc8011d3a1d003073f015f2394ebe8d7ba` | mixed: AGPL-3.0 + commercial `/* @license Enterprise */` files + MIT packages (`LICENSE`, 39965 bytes) | Reference only, no vendor |
| 79 | `krayin/laravel-crm` | `d8f56150214ac5f89f3f6f5fc10e9254e84ec567` | MIT (`LICENSE`, 1078 bytes) | Whole, `vendor/laravel-crm` (1397 files, 45,349,911 bytes), optIn |
| 80 | `Channel-Wise/outreach-wise` | `36e91b262f568104ce9bf29479bc28d154fde5bb` | MIT (`LICENSE`, 1069 bytes) | Whole, `vendor/outreach-wise` (110 files, 3,439,916 bytes), optIn |
| 81 | `AbdelftahZowail/Quickly` | `df59cb62bb22ea983b66c5e33489da930c4427c7` | MIT (`LICENSE`, 1077 bytes) | Whole, `vendor/quickly` (375 files, 9,762,408 bytes), optIn |
| 82 | `Bhanuteja005/openprospect` | `6c11160dadfbc826c17dfcb0022ad16b8ed46a44` | MIT (`LICENSE`, 1082 bytes) | Whole, `vendor/openprospect` (121 files, 500,765 bytes), optIn |
| 83 | `Makeph/coldforge` | `2cb96aa98c8e15ceb1cdce19b116e5da610978be` | MIT (`LICENSE`, 1063 bytes) | Whole, `vendor/coldforge` (63 files, 302,468 bytes), optIn |
| 84 | `eracle/OpenOutreach` | `4e1b6464e67795e544f2b23269daa8adcd81cd46` | Apache-2.0 (`LICENCE.md`, 11358 bytes) | Whole, `vendor/openoutreach` (42 files, 7,490,056 bytes), optIn |
| 85 | `contactout/campaigns` | `feceec7cf31839d81d56669a74b3e664956b3c0d` | MIT (`LICENSE`, 1067 bytes) | Whole, `vendor/campaigns` (671 files, 12,533,744 bytes), optIn |

Twenty is left out because its real LICENSE at the pinned commit is not a clean
free/open-source licence: files marked `/* @license Enterprise */` are under a
commercial licence and some packages are MIT, while the repository is about
4.1 GB. A whole tree would include non-free commercial files. It stays a
reference link only; no twenty code is vendored or copied into MIT source.

The seven vendored repos keep their original licence file, upstream files and
`.gitignore`, `AVANTE-PROVENANCE.md`, and a per-file sha256 manifest in
`registry/vendor-repos.json`. OpenOutreach keeps `LICENCE.md`,
`LEGAL_NOTICE.md` and `PRIVACY_NOTICE.md`; its paid third-party data provider
and email finder are optional and not used. Each repo has an `optIn: true`
entry in `licenses.json`, `THIRD_PARTY_NOTICES.md` and the generated licence
module. Dependencies for the upstream apps are not installed here, so builds
are skipped and named in `buildNote`; manifests verify every file and licence
hash. Loading any part needs no paid tier or key.

## Wiring: deal pipeline and outreach drafts

Avante-owned code only; no vendor file is copied or edited:

- `packages/avante-engine-sdk/src/outreach-tools.js` (exported as
  `@avante/engine-sdk/outreach-tools` and from the barrel) holds:
  - Seven part records with capability tags and optional token env names.
  - Deal stages `lead`, `talked`, `pitched`, `won`, `lost`
    (`createDeal`, `updateDeal`, `moveDeal`, `handleReply`, `canFollowUp`,
    `dueDeals`, `pipelineSummary`). Active stages need a valid next-step date
    (`YYYY-MM-DD`). A reply marks `replied` and stops follow-ups; `won` and
    `lost` also stop follow-ups.
  - Drafting in Ava's voice (`draftOutreach`, `draftFollowUp`), always a draft
    with `requiresApproval: true` and `sent: false`. A follow-up refuses after
    a reply or closed deal. `redactSecrets` scrubs tokens, keys, passwords and
    bearer strings before text reaches a draft.
  - `approveDraft` accepts only Andy as approver. `sendDraft` refuses without
    Andy's approval, refuses more than one recipient (no bulk lists), needs a
    supplied transport, and never sends on its own.
  - Optional token status (`outreachTokenLine`, `outreachPartStatus`,
    `outreachStatusLines`, `findOptionalToken`). A missing optional token
    returns one plain line naming the env vars (for example `GOOGLE_CLIENT_SECRET`,
    `SMTP_PASSWORD`, `ANTHROPIC_API_KEY`) and never throws. Token values are
    never printed.
- `scripts/ava-pipeline.mjs` (`npm run pipeline -- ...`) gives `status`,
  `parts`, `token <id>` / `check <id>`, `policy` and `stages`. `status` and
  `token` exit 0 when tokens are missing and print one plain line. No network
  call is made and no vendor app or mail transport is launched.

## Privacy rules

The toolkit and its docs follow these rules, printed by `ava-pipeline policy`:

- No scraping behind logins.
- No buying personal data.
- No bulk spam; draft one-to-one outreach only, and `sendDraft` refuses multi-recipient lists.
- Redact secrets before saving or showing a draft.
- Never send without Andy's explicit yes.
- Stop follow-ups as soon as a reply arrives.

No vendor scraping, data buying, scraping behind logins or live sending is run
by this pass. The vendor trees are kept whole, untouched and opt-in.

## Invariants and proofs

| Invariant | Proof |
| --- | --- |
| Licence gate before copying | `node scripts/check-absorb.mjs` validates all 85 rows; `scripts/test-absorb-outreach-chunk-b.mjs` checks rows 78–85 exact repo/URL/full commit/SPDX and licence URL+bytes+sha256 offline, and that Twenty has no vendor folder, vendor-registry entry or licences.json entry. |
| Every absorbed repo has its own licence file and pinned commit | The chunk test checks all 30 vendor registry entries: full 40-char commit, GitHub URL, existing non-empty `licenseFile` inside the folder matching `licenseSha256`, and `verifyRepo` returns `[]`. Counterexamples reject a wrong licence hash, a missing licence file and banned licences. |
| MIT files contain no vendor code | All chunk B rows have `copied: []`; `findVendorCopyFaults` returns `[]` over all 30 vendor trees and the whole source tree; counterexample copies each new vendor licence file into a temp `packages/outreach/` file and proves the guard catches it, then clears after changing bytes. The only skipped source path is the pre-existing root `.python-version` (`3.12`), a generic runtime pin that `test-fcc` already ties to `vendor/free-claude-code/.python-version`; it is not vendor code. |
| Missing optional tokens give a plain line and never crash | Chunk test exercises 120 seeded env combinations plus `undefined`, `null`, primitives, null-prototype object and throwing getter/Proxy; missing cases return one no-newline line `optional token missing; set ...`, present cases name the token variable without the secret. CLI runs with all outreach token env vars removed: `status` exits 0 with 7 one-line statuses; `token coldforge` exits 0 with one plain line. |
| Whole vendor trees are tracked and unmodified | Chunk test lists `git ls-files` for each new folder and asserts every manifest path is tracked and no `!!` ignored files remain; `node scripts/vendor-agents.mjs --check` verifies 30/30 trees. |
| Deals keep a next-step date and reply stops follow-ups | `draftFollowUp` refuses a replied or closed deal; property test creates 100 random deals and stages, asserting next-step validation, `dueDeals` order and `canFollowUp` false after reply/won/lost. |
| Never send without Andy's yes; no bulk spam; redact secrets | Property test tries 100 approval/approver combinations; the transport is called once only when `approved: true` and approver is `Andy`, otherwise it throws and the stub is called 0 times. Bulk comma recipients are refused; token/password/Bearer strings are redacted idempotently. |

## Checks

Run after the edits on `master`:

- `node scripts/check-absorb.mjs` — 85 ledger rows, 30 whole vendor repos, pass.
- `node scripts/absorb-ledger.mjs --check` — generated doc matches (85 rows).
- `node scripts/check-licences.mjs --media` — 75 entries pass.
- `node scripts/notices.mjs --check` — notices and generated module match.
- `node scripts/vendor-agents.mjs --check` — 30/30 trees match manifests.
- `node --test scripts/test-absorb-outreach-chunk-b.mjs` — 8/8 pass.
- `npm run check:absorb`, `node scripts/test-parts.mjs absorb` and `npm run typecheck` pass.
- `node scripts/build-embedded.mjs --check` — embedded copy matches.

No speed target and no speed claim. Halving this change is not possible without
dropping required upstream files, the licence-gate rows, the deal/outreach
logic or the invariant tests.
