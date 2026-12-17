# Absorb: pitch decks and proposals, chunk C (links 86–91)

Chunk C is the last growth-repo absorb chunk: pitch decks and proposals for
client briefs. Chunk A (creator discovery and analytics, links 71–77,
`e800bcd2`) and chunk B (outreach and pipeline, links 78–85) are already
landed. Licence gate first; all six repos here have a clean permissive licence
at the pinned commit and are kept whole under `vendor/`.

## Ledger and vendor result

| Link | Repo | Pinned commit | Licence at commit | Result |
| ---: | --- | --- | --- | --- |
| 86 | `FluidForm-ai/fluiddocs-deck-builder` | `cf389f8694b01e8d55350afb5497b1961283b5c7` | MIT (`LICENSE`, 1069 bytes) | Whole, `vendor/fluiddocs-deck-builder` (117 files, 10,504,966 bytes), optIn |
| 87 | `isatimur/presentation-md` | `4f9edcc9d0fcf46b15cccdb64314d80c0fe11ee3` | MIT (`LICENSE`, 1072 bytes) | Whole, `vendor/presentation-md` (1509 files, 88,800,604 bytes), optIn |
| 88 | `NaimiAI/presentation-kit` | `e4af50fc46542dee861ab8ba667d33e9b55bfc00` | MIT (`LICENSE`, 1062 bytes) | Whole, `vendor/presentation-kit` (511 files, 18,698,797 bytes), optIn; local build path only |
| 89 | `presenton/presenton` | `607944d4594112b339018805ebde073e2ed5be93` | Apache-2.0 (`LICENSE`, 11340 bytes) | Whole, `vendor/presenton` (11,693 files, 416,240,487 bytes), optIn |
| 90 | `SlideSpeak/slide-design-skill` | `5e87d8ae71f6306e0c88f4910e6c09114581d91b` | MIT (`LICENSE`, 1067 bytes) | Whole, `vendor/slide-design-skill` (181 files, 10,329,630 bytes), optIn |
| 91 | `zwayth/pitchlab` | `ff703852b54651cb7b11b8137ca1d92945df6477` | MIT (`LICENSE`, 1066 bytes) | Whole, `vendor/pitchlab` (12 files, 599,316 bytes), optIn |

No repo in this chunk failed the licence gate. Each licence was read at the
pinned commit and matched a fresh fetch from
`https://raw.githubusercontent.com/<repo>/<commit>/LICENSE` (sha256 and byte
count in `registry/absorb-ledger.json`). No vendor folder is edited. Each keeps
its upstream files and `.gitignore`, `AVANTE-PROVENANCE.md`, a sha256 manifest
in `registry/vendor-repos.json`, an `optIn: true` `licenses.json` entry, notices
and the generated licence module. Presenton also keeps its `NOTICE`,
`servers/fastapi/LICENSE`, bundled font and icon licences.

Dependencies for the upstream apps are not installed here, so builds are
skipped and named in `build` / `buildNote`; manifests verify every file and
licence hash. The `presentation-kit` hosted publishing side is not taken or
wired: only its local static build is used. Loading any part needs no paid tier
or key.

## Wiring: proposal builder and deck

Avante-owned code only; no vendor file is copied or edited:

- `packages/avante-engine-sdk/src/proposal-tools.js` (exported as
  `@avante/engine-sdk/proposal-tools` and from the barrel):
  - Six part records with capabilities and optional key env names.
  - `proposalKeyLine`, `proposalPartStatus`, `proposalStatusLines` and
    `findOptionalKey`: missing optional keys return one plain line naming the
    env vars. `presentation-md` needs no key (`ready; no key needed`). Optional
    keys cover hosted publishing (`FLUIDDOCS_URL`, `NAIMI_TOKEN`), model/storage
    providers (`OPENAI_API_KEY`, `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY`,
    `OLLAMA_URL`, `AZURE_OPENAI_API_KEY`) and optional images (`FAL_KEY`,
    `PEXELS_API_KEY`, `UNSPLASH_ACCESS_KEY`). A missing key never fails a part
    and a key value is never printed.
  - `creatorErrors`, `normalizeCreator`, `shortlistCreators`: creator shortlist
    with proof numbers (followers, average recent-post views, engagement rate,
    score) and up to three recent posts with views, likes, comments, date and
    safe http(s) links. Numbers come from supplied records; no number is
    invented, and malformed records are rejected.
  - `reachEstimate`: sums followers and average views from the shortlist and
    gives a low/high views range (60%–130% of summed average views), weighted
    engagement and the method. It is labelled an estimate, not a guarantee.
  - `DEFAULT_PACKAGE_TIERS`, `tierErrors`, `normalizeTiers`: three default
    package tiers with deliverables and prices; caller can pass custom tiers and
    currency. `priceOptions` gives one-off, two-milestone and 90-day retainer
    amounts per tier, plus a recommended tier from the budget.
  - `buildTimeline`: weekly kickoff, creator lock, production, review and launch
    phases that stay within the brief's 1–52 week window.
  - `buildProposal`: validates the brief and returns the complete proposal
    data. `renderProposalHtml`: returns one self-contained HTML deck with no
    script and no external stylesheet or font, in the Glitch/Shy black
    (`#0b0b0b`), white (`#ffffff`) and orange (`#ff5a00`) style. Every user
    string is HTML-escaped and post links are limited to http(s) without
    credentials.
- `scripts/ava-proposal.mjs` (`npm run proposal -- ...`): `status`, `parts`,
  `key <id>` / `check <id>`, `tiers`, `style`, and
  `build <brief.json> --out <deck.html>`. The build command reads a local JSON
  file and writes the deck locally. It makes no network call and launches no
  vendor app.

## Invariants and proofs

| Invariant | Proof |
| --- | --- |
| Licence gate before copying | `scripts/test-absorb-proposal-chunk-c.mjs` checks links 86–91 exact repo/URL/full commit/SPDX and licence URL, bytes and sha256 offline; every row has a clean MIT or Apache-2.0 licence, `isPermissiveAbsorbLicence` passes, and `check-absorb` passes over 91 rows. |
| Every absorbed repo has its own licence file and pinned commit | The chunk test checks all 36 vendor registry entries for a full 40-char commit, GitHub URL, existing non-empty `licenseFile` inside the folder matching `licenseSha256`, and `verifyRepo` returns `[]`. Counterexamples reject a wrong licence hash, a missing licence file and banned licences. |
| MIT files contain no vendor code | All chunk C rows have `copied: []`; `findVendorCopyFaults` returns `[]` over all 36 vendor trees and the whole source tree; the counterexample copies each new vendor licence file into a temp `packages/proposal/` file and proves the guard catches it, then clears after changing bytes. The copy guard skips only the pre-existing generic root `.python-version` pin and Presenton's third-party font folder `servers/nextjs/public/vendor/fonts/` (DM Sans and EB Garamond files Avante already ships); all presenton code and licence files are still checked. |
| Missing optional key gives one plain line and never crashes | Chunk test exercises 120 seeded env combinations plus `null`, primitives, null-prototype object and throwing getter/Proxy; missing-key parts return one no-newline line, keyed parts never leak the value, and `presentation-md` returns `ready; no key needed`. CLI with all proposal key env vars removed: `status` exits 0 with 6 one-line statuses; `key pitchlab` exits 0 with one line. |
| Whole vendor trees are tracked and unmodified | Chunk test lists `git ls-files` for each new folder and asserts every manifest path is tracked and no `!!` ignored files remain; `node scripts/vendor-agents.mjs --check` verifies 36/36 trees. |
| Honest proposal numbers and brand style | `buildProposal` rejects empty client/goal, invalid budget/weeks/tiers and creators without positive proof numbers or recent posts. Property tests build random creator sets and check shortlist ordering, proof fields and reach bounds. Deck test asserts black/white/orange CSS, 7 slides, no `<script>` or external stylesheet, and 60 seeded injection strings stay escaped. CLI build writes the deck and exits 0; invalid JSON and invalid briefs exit 2 with one plain line and no stack. |

## Checks

- `node --test scripts/test-absorb-proposal-chunk-c.mjs` — 8/8 passed.
- `npm run check:absorb` — 65/65 passed (91 ledger rows, 36 vendor repos, 81 licences).
- `node scripts/absorb-ledger.mjs --check` — generated doc matches (91 rows).
- `node scripts/check-licences.mjs --media` — 81 entries pass.
- `node scripts/notices.mjs --check` — notices and generated module match.
- `node scripts/vendor-agents.mjs --check` — 36/36 trees match manifests.
- `node scripts/test-parts.mjs absorb` — 108/108 passed.
- `npm run typecheck` — passed.
- `node scripts/build-embedded.mjs --check` — embedded copy matches.

No speed target and no speed claim. Halving this change is not possible without
dropping intact upstream vendor trees, the licence-gate rows, the proposal/deck
logic or the invariant tests.
