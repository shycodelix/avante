# absorb-webdesign / 0001 — the licence gate for Pass 3

**Pass:** 3 of 3 — web design and creative tools (18 sites).
**Read:** 2026-12-16.
**Outcome:** **18 of 18 checked — 4 `code`, 14 `reference`.** No site's closed
or paid material was copied. Where a site has an open-source part, its
repository was gated like Pass 1 and vendored whole in `vendor/<slug>/` by
`.github/workflows/absorb-vendor.yml`.

## The four with an open-source part

| id | site | repository | licence | commit |
|---|---|---|---|---|
| R-096 | ascii-magic.com/ascii | `kailashsr38/ascii-magic-art` | MIT | `b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1` |
| R-110 | toolcraft.sh | `pixel-point/toolcraft` | MIT | `1c9e240c3487d9d8f70765d785f85b473235fb92` |
| R-111 | dialkit.dev | `joshpuckett/dialkit` | MIT | `cb3eddeca28f1116dafeec4dab97700f37f13d07` |
| R-113 | ideogram.ai | `ideogram-oss/ideogram-4` | Apache-2.0 | `990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2` |

`ideogram-oss/ideogram-4` has Apache-2.0 code, but its model weights are gated on
Hugging Face under the Ideogram 4 Non-Commercial licence: **link-only, never
downloaded** (`https://huggingface.co/ideogram-ai/ideogram-4-nf4`). The hosted
ideogram.ai API is paid and stays out.

## The fourteen without one — idea only, no code

- **R-097 backgrounds.supply/tools/animated** — path 404, no repo or licence.
- **R-098 whirrls.com** — paid Lemon Squeezy pack; closed and paid.
- **R-099 profiles.gallery** — closed gallery, assets belong to their companies.
- **R-100 designbookmark.com** — closed tool directory.
- **R-101 neaticons.com** — 201 free icons plus $49/$129 paid tiers, no open licence.
- **R-102 shotreel.app** — freemium closed, Pro $9/month or $149.
- **R-103 refero.design** — closed UI reference gallery.
- **R-104 vibrant.design** — closed inspiration gallery.
- **R-105 inspicado.com** — closed design reference gallery.
- **R-106 readymag.com** — closed editorial builder.
- **R-107 sceneries.ai** — closed AI image gallery.
- **R-108 premotio.com** — freemium closed, Pro $15.
- **R-109 dotforge.vercel.app** — closed dither builder, no licence shown.
- **R-112 slidshift.com** — 135 free slides behind an account, Pro opens all 1,180.

Ledger rows are R-096…R-113 in `docs/ABSORB-LEDGER.md` and
`registry/absorb-ledger.json`, with URL and commit sha where a commit exists.

## Invariants and proof

1. **A row exists before code is copied.** `scripts/absorb-vendor.mjs` refuses
   any plan row whose ledger verdict is not `code`; the four new plan rows are
   checked by it on this push.
2. **`reference` means notes and links only.** The fourteen reference rows are
   absent from the vendor plan and nothing from them is in `vendor/`.
3. **No weights are downloaded.** The only weights named are ideogram-4's, and
   they are a link.

No bug was fixed in this pass (rule 3 does not apply). No engine code was deleted
or added: lines removed 0; lines added are the ledger rows, the vendor-plan rows
and this note (rule 2).

## Speed

**No speed target.** Nothing in this pass is benchmarked; motion stays on and
none of the ideas claim a performance change.

## Model

Kimi k3.1 pro, in this chat; no lane routed.

## Decisions

- **The four open-source trees stay on this branch until a technique is
  rewritten in Avante's own code** (decided 2026-12-16), the same rule as the
  rest of `vendor/`.
- Still open: which of the fourteen closed sites are worth using as visual
  references only.
