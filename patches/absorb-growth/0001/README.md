# absorb-growth / 0001 — the licence gate for Pass 2

**Pass:** 2 of 3 — marketing and business development.
**Read:** 2026-12-16.
**Outcome:** **21 of 21 gated — 17 `code`, 4 `reference`.** No absorbed line was
copied into an Avante source file; the `code` rows are vendored whole in their
own `vendor/<slug>/` folders by `.github/workflows/absorb-vendor.yml`, from
`registry/absorb-vendor.json`.

## The gate

Each repo's SPDX id and default branch came from the GitHub repository metadata,
and the commit sha from that branch's git ref. The four that could not be taken
on the metadata alone were read at their commit:

- **R-076 `iftechio/easykol-skills`**, **R-077 `tigerless-labs/influencer-discovery`**
  and **R-078 `Crynge/InfluencerHub`** have no licence file and the API reports no
  licence. No permission at all means no code.
- **R-082 `twentyhq/twenty`** is AGPL-3.0 (licence text read at `a873317`).
  Copyleft, so reference only and at most a separate optional tool; no code into
  the MIT tree.

The other seventeen are MIT or Apache-2.0 (`eracle/OpenOutreach` uses the British
spelling `LICENCE.md`). All commits are pinned in `docs/ABSORB-LEDGER.md` and
`registry/absorb-ledger.json` as R-075…R-095.

## What each code row is for

Creator discovery and analytics: `influencex` (R-075), `viral-scout` (R-079),
`creator-analytics` (R-080), `instagram-analytics-mcp` (R-081). Outreach and
pipeline: `laravel-crm` (R-083), `outreach-wise` (R-084), `Quickly` (R-085),
`openprospect` (R-086), `coldforge` (R-087), `OpenOutreach` (R-088),
`campaigns` (R-089). Pitch decks and proposals: `fluiddocs-deck-builder` (R-090),
`presentation-md` (R-091), `presentation-kit` (R-092, local build only — its paid
hosting is left out), `presenton` (R-093), `slide-design-skill` (R-094),
`pitchlab` (R-095).

The user brief's Ava shapes — a SEA creator board (PH, ID, MY, SG, TH, VN) with
sources and numbers, a client pipeline with a next-step date, outreach drafts
that wait for the user's yes and stop on reply, and a proposal builder — are the
rewrite targets. None of them is written here yet, by the recorded decision that
`vendor/` moves to `master` only after a technique is rewritten in Avante's own
code.

## Invariants and proof

1. **A row exists before code is copied.** `scripts/absorb-vendor.mjs` refuses
   any plan row whose ledger verdict is not `code` (`absorb-vendor: refusing
   <slug> — ledger says <verdict>`, exit 1). This fired in Pass 1; the new 17 rows
   are checked by the same gate on this push.
2. **`reference` means notes and links only.** The four `reference` rows are
   absent from `registry/absorb-vendor.json`.
3. **No weights are downloaded.** No Pass 2 repo carries weights; model-based
   helpers stay link-only.

No engine code was deleted or added: lines removed 0; lines added are the ledger
rows, the vendor-plan rows and this note (rule 2).

### One bug fixed in the machinery

The first vendor run for this pass crashed after copying `laravel-crm`: its tree
carries a dangling `.ai/skills` symlink and `sizeMb` followed symlinks with
`statSync`, so the job exited 1 before writing `PROVENANCE.md`. The walker now
counts regular files only and never follows a symlink. `scripts/test-absorb-vendor.mjs`
is the property test: a tree with a regular file and a dangling symlink sizes to
the regular file's bytes with exit 0 (before the fix, exit 1 `ENOENT`), and it
runs in `npm test` and in the vendor workflow.

## Speed

**No speed target.** Nothing in this pass runs at frame time or is benchmarked;
no before/after numbers exist and none are claimed.

## Model

Kimi k3.1 pro, in this chat; no lane routed.

## Decisions

- **Vendoring stays on this branch until a technique is rewritten in Avante's
  own code** (decided 2026-12-16). The seventeen trees stay on
  `freebuff-absorb-1`; `vendor/` does not move to `master` before the rewrite.
- **`twentyhq/twenty` is a separate optional tool** (decided 2026-12-16): run
  standalone as its own AGPL-3.0 service, never vendored into `vendor/` and no
  code copied into Avante's MIT files; row R-082 stays `reference`.
- Still open: whether to ask the three no-licence owners for a licence.
