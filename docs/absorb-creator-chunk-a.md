# Absorb: creator discovery and analytics, chunk A (links 71–77)

Chunk A of the growth-repo absorb list: seven creator discovery, analytics and
reach-tracking repositories in `registry/absorb-ledger.json`. Licence gate
first; whole vendor trees only for repos with their own permissive LICENSE;
no vendor code in Avante's MIT source.

## Ledger and vendor result

| Link | Repo | Pinned commit | Licence at commit | Result |
| ---: | --- | --- | --- | --- |
| 71 | `oratis/influencex` | `97d3bcc0c650d6702b6c92b1378a380a5617a04e` | MIT (`LICENSE`, 1080 bytes) | Whole, `vendor/influencex` (325 files, 3,443,953 bytes), optIn |
| 72 | `iftechio/easykol-skills` | `2724beeada3ffb25731776158cd82545d35ad35e` | NOASSERTION: no LICENSE/COPYING at commit | Left out, no vendor |
| 73 | `tigerless-labs/influencer-discovery` | `5762bd82cca37e78b4f2e25abe64e09695cea216` | NOASSERTION: no LICENSE/COPYING at commit | Left out, no vendor |
| 74 | `Crynge/InfluencerHub` | `c3c5b4527ba6cc47f69c35dc61f387af3985320c` | NOASSERTION: README links missing LICENSE | Left out, no vendor |
| 75 | `disit-tech/viral-scout` | `005598a007e81664fcb8b017fae74f5dc2cd2253` | MIT (`LICENSE`, 1076 bytes) | Whole, `vendor/viral-scout` (453 files, 25,648,995 bytes), optIn |
| 76 | `BenAbdou1001/creator-analytics` | `3c17dc8638fe3543fc00b3de0ae338652eae4ac6` | MIT (`LICENSE`, 1076 bytes) | Whole, `vendor/creator-analytics` (252 files, 4,135,218 bytes), optIn |
| 77 | `BilalTariq01/instagram-analytics-mcp` | `82c3017c52915b71fa884ef789edeea86364bbb8` | MIT (`LICENSE`, 1087 bytes) | Whole, `vendor/instagram-analytics-mcp` (61 files, 551,392 bytes), optIn |

The three left-out repos have no licence file at their pinned commits and the
GitHub API detects no licence (`license: null`). README/package claims of MIT
are recorded, but without a LICENSE file the default is all rights reserved and
no code is copied, vendored or run. If upstream adds a LICENSE, add a new
pinned commit and reconsider.

The four vendored repos keep their original `LICENSE`, upstream files and
`.gitignore`, `AVANTE-PROVENANCE.md`, and a per-file sha256 manifest in
`registry/vendor-repos.json`. Each has an `optIn: true` entry in
`licenses.json`, `THIRD_PARTY_NOTICES.md` and the generated licence module.
Dependencies for the upstream apps are not installed here, so their builds are
skipped and named in `buildNote`; manifests verify every file and licence hash.

## Wiring: creator-talent toolkit

No vendor code is copied or edited. Avante-owned code adds the part list,
offline capability search and token status:

- `packages/avante-engine-sdk/src/creator-tools.js` (exported as
  `@avante/engine-sdk/creator-tools` and from the barrel) lists the four
  creator parts with capability tags for discovery, contacts, outreach,
  analytics, viral outliers and reach tracking.
- `creatorTokenLine`, `creatorPartStatus`, `creatorStatusLines`,
  `discoverCreatorParts`, `findMetaToken` and `hasMetaToken` are pure and
  offline. The Instagram part checks `INSTAGRAM_ACCESS_TOKEN` >
  `META_ACCESS_TOKEN` > `FACEBOOK_ACCESS_TOKEN` > `META_ADS_ACCESS_TOKEN`;
  when none is set it returns exactly one plain line naming the variables and
  never throws. Token values are never printed.
- `scripts/ava-creators.mjs` (`npm run creator -- ...`) gives `status`, `parts`,
  `token <id>` / `check <id>` and `discover <need>`. `status` and `token` exit 0
  when the Meta token is missing and print the plain line. No network call is
  made and no vendor app is launched.

## Invariants and proofs

| Invariant | Proof |
| --- | --- |
| Licence gate before copying | `node scripts/check-absorb.mjs` validates all 77 rows; `scripts/test-absorb-creator-chunk-a.mjs` checks rows 71–77 exact repo/URL/full commit/SPDX and licence URL+bytes+sha256 offline, and that the three NOASSERTION repos have no vendor folder, vendor-registry entry or licences.json entry. |
| Every absorbed repo has its own licence file and pinned commit | The chunk test loops every vendor registry entry (23): full 40-char commit, GitHub URL, existing non-empty `licenseFile` inside the folder matching `licenseSha256`, and `verifyRepo` returns `[]`. Counterexamples: a wrong licence hash, a missing licence file and banned licences are rejected. |
| MIT files contain no vendor code | All chunk rows have `copied: []`; `findVendorCopyFaults` returns `[]` over all 23 vendor trees and the whole source tree; counterexample copies each new vendor `LICENSE` into a temp `packages/creator/` file and proves the guard catches it, then clears after changing bytes. |
| Missing optional token gives a plain line and never crashes | Chunk test exercises 120 seeded env combinations plus `undefined`, `null`, primitives, null-prototype object and throwing getters/Proxy; each missing case returns one no-newline line `instagram-analytics-mcp: token missing; set ...`, present cases name the token variable without the secret. CLI runs with all Meta token env vars removed: `status` exits 0 with 4 one-line statuses; `token instagram-analytics-mcp` exits 0 with one plain line. |
| Whole vendor trees are tracked and unmodified | Chunk test lists `git ls-files` for each new folder and asserts every manifest path is tracked and no `!!` ignored files remain; `node scripts/vendor-agents.mjs --check` verifies 23/23 trees. |

## Checks

Run after the edits on `master`:

- `node scripts/check-absorb.mjs` — 77 ledger rows, 23 whole vendor repos, pass.
- `node scripts/absorb-ledger.mjs --check` — generated doc matches (77 rows).
- `node scripts/check-licences.mjs --media` — 68 entries pass.
- `node scripts/notices.mjs --check` — notices and generated module match.
- `node scripts/vendor-agents.mjs --check` — 23/23 trees match manifests.
- `node --test scripts/test-absorb-creator-chunk-a.mjs` — 7/7 pass.
- `npm run check:absorb` and `npm run typecheck` pass.

No speed target and no speed claim. Halving this change is not possible without
dropping required upstream files, the licence-gate rows, the toolkit status
logic or the invariant tests.
