# portraits/0001 — real Abaddon, BOOM and Lionne photographs

Target repository: **shycodelix-site**, branch **main**  
Base SHA: **b5496a507ca078930c252fcf9ee6584ca2c22d75** (`chore(site): apply the engine patch set brand-marks/0002`)  
Patch files: the full binary patch is 167.59 MB (SHA-256 `758587e39cdb44b243394f1311dbd643a78b6b074cc158cad144b9313925534f`), which is over GitHub's 100 MB file limit, so it is stored as three byte-identical parts in this folder:

- `0001-portraits.patch.part-00` (60 MiB)
- `0001-portraits.patch.part-01` (60 MiB)
- `0001-portraits.patch.part-02` (about 48 MiB)

Apply from a clean `shycodelix-site` checkout at the base SHA by concatenating the parts into `git apply`:

```sh
cat patches/portraits/0001/0001-portraits.patch.part-* | git apply
```

Concatenating the three parts gives the exact 167.59 MB patch verified against the base SHA.

This is a patch set only. No consumer repository was pushed, `avante` master holds no photo files, and the engine pin was not touched.

## What changed

- Added the 35 native JPEGs from the Drive folder under `public/photos/` with team/number names (for example `abaddon-4t1a0687.jpg`, `boom-bme01103.jpg`, `lionne-73_03856.jpg`, `lionne-wacky-poster.jpg`). Originals are native size, not cropped, not upscaled, and their pixel data was not edited.
- Added matching display copies under `public/photos/web/` at max 2400 px on the long side, JPEG quality 85. The new entries use the `web/` copy as `src` and the original as the largest `srcset` source (two candidates: `web/` width and native width).
- Wired the new photos into the existing photos/work blocks without reordering or renaming sections and without design changes:
  - `app/photo-set.js` (new): metadata for all 35 photos: `src`, `srcSet`, `width`, `height`, `ar`, `label`, `note`, `credit` and a real `alt` naming the team.
  - `app/data.js`: prepended 6 new photos to the career strip `photos`; added all 28 new solo portraits to `archive.me`; added the 6 Abaddon team frames to `archive.team`. Old placeholder entries remain after the new ones.
  - `components/Photos.js`: passes `srcSet`, `sizes`, `width` and `height` on archive images (entries without `srcSet` are unchanged).
  - `app/about/page.js`: passes `srcSet`, `sizes`, `width` and `height` on portrait images.
  - `lib/home-data.js` + `components/HomeView.js`: the Abaddon, BOOM and Lionne home work thumbnails now use the new photos and their `srcset`.
  - `app/work/more-studies.js`: Abaddon and Lionne leads use new photos with `srcSet`; Abaddon gains a gallery of new team/solo frames; Lionne gains a gallery with the WACKY poster as the case/event image plus the ID and solo frames.
  - `app/work/case-studies.js`: `vcl-ph` lead uses a new Abaddon team frame; `ti11` gains a gallery of new BOOM solo frames; `vcl-ph` gains an Abaddon gallery. The old `boom-team.jpg` / team webp fallbacks remain because the folder has no new BOOM group frame.
  - `scripts/test-photos.mjs` (new) and `scripts/test.mjs`: property tests wired into `npm test`.
- Old `public/photos/` placeholders are untouched and stay as the last-resort fallback: `abaddon-solo.jpg` 85,787 B, `abaddon-team.jpg` 171,787 B, `boom-solo.jpg` 97,210 B, `boom-team.jpg` 211,577 B, `lionne.jpg` 145,883 B, plus `main.jpg` and `studio.jpg`.

## Originals versus display copies

| Team | Files | Native originals | `web/` display copies |
| --- | ---: | ---: | ---: |
| Abaddon Esports | 13 | 59,567,006 B (59.57 MB) | 3,758,636 B (3.76 MB) |
| BOOM Esports | 17 | 27,951,104 B (27.95 MB) | 3,269,951 B (3.27 MB) |
| Lionne Esports | 5 | 40,879,885 B (40.88 MB) | 2,821,917 B (2.82 MB) |
| **Total** | **35** | **128,397,995 B (128.40 MB / 122.45 MiB)** | **9,850,504 B (9.85 MB / 9.39 MiB)** |

Display copies are 118,547,491 B (about 92.3%) smaller than the originals. The originals stay available at `/photos/<name>.jpg` and are the largest `srcset` candidate; the page defaults to the `web/` copies.

## Invariants proved

`node --test scripts/test-photos.mjs` — **5 tests, 5 pass**:

1. **Every photo on the page resolves to an existing file.** Recursively extracts every `/photos/...` URL from `photos`, `archive`, `caseStudies`, `moreStudies`, `HOME_WORKS` and the new photo sets, including both `srcSet` candidates, and asserts each file exists under `public/`.
2. **No image is served larger than its original.** For all 35 new photos, parses JPEG dimensions (with EXIF orientation) and asserts each `web/` copy is no wider/taller than its original, max long side <= 2400 px, no larger in bytes than the original, its `srcset` descriptor matches its width, and the native original has the larger descriptor.
3. **The old placeholder set still exists as fallback.** Checks the exact byte sizes of the five named placeholders, checks `main.jpg` and `studio.jpg` exist, and checks the old placeholder paths are still referenced in `photos`, `archive.me` and `archive.team`.
4. **New photos are wired into portraits, team slots and work pages with team-named alt text.** Checks all 35 alts name their team, all 28 solo portraits are in `archive.me`, all 6 team frames are in `archive.team`, the Lionne lead/gallery includes the poster, the Abaddon/BOOM work galleries use new frames, and the three home work thumbnails carry `srcSet`.
5. **Every photo renderer passes `srcSet` through.** Checks `components/Photos.js`, `app/about/page.js`, `components/HomeView.js` and `app/work/CaseStudy.js`.

Also run and passing:

- `node scripts/check-content.mjs` — content ok: 16 case studies, 62 clips, 4 reels, 12 photos, 4 results, 35 asset paths and 10 sections checked.
- `node scripts/check-images.mjs` — check-images ok: 210 rasters; every image the site renders itself is at least 2x its largest render.
- Static export build: `NEXT_BUILD_MODE=export next build --webpack` (the `--webpack` flag was needed only because this worktree uses a symlinked `node_modules`; `npm run build:export` itself was not changed). Build exit 0.
- Playwright (Chromium, DPR 1) on the six photo-bearing routes `/`, `/about/`, `/work/lionne/`, `/work/abaddon/`, `/work/ti11/`, `/work/vcl-ph/` at 390 px and 1440 px, before and after: **0 image decode failures, 0 failed HTTP responses, 0 broken `<img>`** after the change.

## Page weight before and after

**There is no speed target in this job, and no speed claim is made.** This is not a speed pass. The numbers below show full-page weight after forcing lazy images to load, measured on the static export at DPR 1 with a local server; they are recorded so the increase is explicit, not because performance improved.

| Route | Viewport | Page weight before | Page weight after | Image bytes before | Image bytes after |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 390 | 8.40 MB (8,395,120 B) | 9.89 MB (9,894,059 B) | 3.93 MB (3,929,668 B) | 5.39 MB (5,390,466 B) |
| `/` | 1440 | 8.40 MB (8,395,120 B) | 9.87 MB (9,873,306 B) | 3.93 MB (3,929,668 B) | 5.39 MB (5,390,466 B) |
| `/about/` | 390 | 3.10 MB (3,096,179 B) | 10.15 MB (10,147,036 B) | 0.89 MB (890,103 B) | 7.90 MB (7,896,198 B) |
| `/about/` | 1440 | 3.10 MB (3,096,179 B) | 10.15 MB (10,147,036 B) | 0.89 MB (890,103 B) | 7.90 MB (7,896,198 B) |
| `/work/lionne/` | 390 | 3.06 MB (3,060,806 B) | 5.74 MB (5,739,789 B) | 0.85 MB (849,008 B) | 3.53 MB (3,525,042 B) |
| `/work/lionne/` | 1440 | 3.04 MB (3,042,802 B) | 5.74 MB (5,739,789 B) | 0.85 MB (849,008 B) | 3.53 MB (3,525,042 B) |
| `/work/abaddon/` | 390 | 3.44 MB (3,443,108 B) | 4.59 MB (4,594,844 B) | 1.18 MB (1,175,382 B) | 2.38 MB (2,379,116 B) |
| `/work/abaddon/` | 1440 | 3.07 MB (3,069,297 B) | 4.59 MB (4,594,844 B) | 0.87 MB (874,912 B) | 2.38 MB (2,379,116 B) |
| `/work/ti11/` | 390 | 3.29 MB (3,285,382 B) | 3.68 MB (3,679,609 B) | 1.02 MB (1,015,198 B) | 1.46 MB (1,464,381 B) |
| `/work/ti11/` | 1440 | 3.02 MB (3,022,164 B) | 3.68 MB (3,679,609 B) | 0.83 MB (826,427 B) | 1.46 MB (1,464,381 B) |
| `/work/vcl-ph/` | 390 | 3.25 MB (3,246,053 B) | 4.35 MB (4,353,050 B) | 0.98 MB (975,224 B) | 2.14 MB (2,137,834 B) |
| `/work/vcl-ph/` | 1440 | 2.99 MB (2,985,675 B) | 4.35 MB (4,353,050 B) | 0.79 MB (790,451 B) | 2.14 MB (2,137,834 B) |

The weight rises on the photo pages because real photos replace small placeholders; the 35 originals total 128.40 MB while the display copies total 9.85 MB and the originals are only the largest `srcset` source.

## Lines removed against added

Source text lines: **27 removed / 695 added**.

- Modified existing files: +103 / -27 (`app/about/page.js` +9/-1, `app/data.js` +19/-1, `app/work/case-studies.js` +22/-5, `app/work/more-studies.js` +25/-14, `components/HomeView.js` +8/-1, `components/Photos.js` +10/-1, `lib/home-data.js` +9/-3, `scripts/test.mjs` +1/-1).
- New text files: +592 (`app/photo-set.js` 411 lines, `scripts/test-photos.mjs` 181 lines).
- Binary files: **70** new JPEGs (35 native originals + 35 `web/` display copies); no existing image was deleted or changed.

## Source content mismatch to decide

The brief's labels do not match all pixels in the Drive folder as downloaded:

- **BOOM Esports (17 files):** all 17 are solo portraits in white or dark jerseys / black hoodie. There is no BOOM team/group frame among the 17, so the old `boom-team.jpg` and `archive/team-boom-*.webp` placeholders remain in the team slot.
- **Lionne Esports (5 files):** `73_02560` is a black-jacket solo ID portrait (not a 2x2 sheet); `73_03032` is a black/white jersey solo portrait on a white backdrop (not a group shot); `73_03856` is a warm-backdrop jersey solo portrait; `IMG_4795` is a close-up solo portrait; `shycodildo.jpeg` / `lionne-wacky-poster.jpg` is the smiling peace-sign jersey poster. There is no Lionne group frame in the folder.

The photos are placed and labelled by what is actually visible in the files. Shy should decide whether to supply real BOOM and Lionne group shots, and whether the Lionne file descriptions should be corrected.

## Provenance

Drive folder: `https://drive.google.com/drive/folders/1q_Hu4LDHx6yyyW2sLxLs1gjHQPhPCPQW` (anyone-with-link reader), 35 JPEGs. These are Shy's own photos, so no licence gate applies. Downloaded with `curl -L "https://drive.google.com/uc?export=download&id=<file id>"`.

| # | Site file | Drive file id | Drive filename |
| ---: | --- | --- | --- |
| 1 | `public/photos/abaddon-4t1a0687.jpg` | `1OUdZf9OFCbPY5cIxeFD8CqqTBue25cwz` | `4T1A0687.jpeg` |
| 2 | `public/photos/abaddon-4t1a0689.jpg` | `1-sbF2H0jibHsv0QS244yeLndiE97asSL` | `4T1A0689.jpeg` |
| 3 | `public/photos/abaddon-4t1a0693.jpg` | `1MsqlcTwzN8VwuYjAy4MOhzUBQE5LyrMB` | `4T1A0693.jpeg` |
| 4 | `public/photos/abaddon-4t1a0694.jpg` | `1_litAsVq267hwjeP6Ed_peIlNdvU5MSo` | `4T1A0694.jpeg` |
| 5 | `public/photos/abaddon-4t1a0698.jpg` | `10y2hvxwjD1UY0GRJCDHgfYyNVsaYrwxx` | `4T1A0698.jpeg` |
| 6 | `public/photos/abaddon-4t1a0699.jpg` | `1qh7jjeFqdZRxLbEldz9pGJtHMfGrkP2m` | `4T1A0699.jpeg` |
| 7 | `public/photos/abaddon-4t1a0700.jpg` | `1Abwl7G7tVWnLGHcz9BT-P3fx7_4p1G-U` | `4T1A0700.jpeg` |
| 8 | `public/photos/abaddon-4t1a0717.jpg` | `1NKc898xkumEDSH_iJ-Ww0b-1MiIVLjMf` | `4T1A0717.jpeg` |
| 9 | `public/photos/abaddon-4t1a0719.jpg` | `1TEjHr-qr_MhX_G-B4E-dgQITyTsrPAED` | `4T1A0719.jpeg` |
| 10 | `public/photos/abaddon-4t1a0720.jpg` | `1i8xbvJabAsqd9TlNbGMBEU1MMzvLRU5D` | `4T1A0720.jpeg` |
| 11 | `public/photos/abaddon-4t1a0721.jpg` | `1eJfbwx6E3zYSbaRFCRT6m_63_BaQCIQt` | `4T1A0721.jpeg` |
| 12 | `public/photos/abaddon-4t1a0722.jpg` | `1_Wdi900tBu-k_aLgUR63t2OLvlaSA80P` | `4T1A0722.jpeg` |
| 13 | `public/photos/abaddon-4t1a0723.jpg` | `1_uQqFndCzEBG-MKqyIyRjNeZXYpShXkr` | `4T1A0723.jpeg` |
| 14 | `public/photos/boom-bme01103.jpg` | `1D-uYDjHcEKWCmuIumD8WH__XwZGZR4dR` | `BME01103.jpeg` |
| 15 | `public/photos/boom-bme01105.jpg` | `1zm_sOUjNrNJqhuYKgWKHm45bGrMvrNkM` | `BME01105.jpeg` |
| 16 | `public/photos/boom-bme01108.jpg` | `1yq03u9ICtXv8BFTBnxFfragygAyRN3WX` | `BME01108.jpeg` |
| 17 | `public/photos/boom-bme01115.jpg` | `16l_Gs4UVvmdPg44ZDWQ8XUqZ9KwP0FsD` | `BME01115.jpeg` |
| 18 | `public/photos/boom-bme01116.jpg` | `1DgyXFjBWpST0TQfirJUcdwEc5gpHjboI` | `BME01116.jpeg` |
| 19 | `public/photos/boom-bme01117.jpg` | `1NrqhYtJO90e2xdN0PIShTybL181uguFU` | `BME01117.jpeg` |
| 20 | `public/photos/boom-bme01119.jpg` | `1hLfCE4CXm6fTyVAyK0D6hHpqKcDvqWLL` | `BME01119.jpeg` |
| 21 | `public/photos/boom-bme01123.jpg` | `1sbkqfxA4NRUJN0sFqfAKl01_cZs9WsgQ` | `BME01123.jpeg` |
| 22 | `public/photos/boom-bme01127.jpg` | `1iOfQRrskUYREwMlPI3GyrQq7jmqJOr0r` | `BME01127.jpeg` |
| 23 | `public/photos/boom-bme01129.jpg` | `1D-VsrsiWaUaeDwVLkwAhtIT3rV3XxoNC` | `BME01129.jpeg` |
| 24 | `public/photos/boom-bme01131.jpg` | `10uCFmX6an_hj4pYcPPzMBMxZ2MMwfjFW` | `BME01131.jpeg` |
| 25 | `public/photos/boom-bme01133.jpg` | `1TBVle8OhGDFYca1VxZUrxieZiMd5g7lV` | `BME01133.jpeg` |
| 26 | `public/photos/boom-bme01139.jpg` | `13ditM_BaZ8ci6jx7XXF3YMoM9eYQUe76` | `BME01139.jpeg` |
| 27 | `public/photos/boom-bme01142.jpg` | `1IIBNnuQvG0VCF7PuCyqMihVcmP6l6n9B` | `BME01142.jpeg` |
| 28 | `public/photos/boom-bme01145.jpg` | `17F8IS59hJe8ipPCBXH_cnXNnuX1X7UfJ` | `BME01145.jpeg` |
| 29 | `public/photos/boom-bme01147.jpg` | `1NN9Hu8hagKB3z-aqwXCo3_l128AEGoAn` | `BME01147.jpeg` |
| 30 | `public/photos/boom-bme01149.jpg` | `1EzIw0R8w7BbGIN1oYPMwSboPHAf_OIFS` | `BME01149.jpeg` |
| 31 | `public/photos/lionne-73_02560.jpg` | `1dYlGQv-3RkYu_hMAmwun-wbWxCuMfngK` | `73_02560.jpeg` |
| 32 | `public/photos/lionne-73_03032.jpg` | `1d6X8P_Lf4V-EyVFY4k-8yT8POeZRsPwj` | `73_03032.jpeg` |
| 33 | `public/photos/lionne-73_03856.jpg` | `1BDv_nT7mLK-aLfCRdGTVKIUirMM2H2TE` | `73_03856.jpeg` |
| 34 | `public/photos/lionne-img_4795.jpg` | `18NOeOI69aequxcspu-LalY8X5KDBDpuw` | `IMG_4795.jpeg` |
| 35 | `public/photos/lionne-wacky-poster.jpg` | `1n3m6WucCqxoUOQ0RLLD5PhKN_oEPWb9K` | `shycodildo.jpeg` |

## Decisions for Shy

- Confirm the BOOM team/group slot should keep the old placeholder until Shy supplies a real BOOM group shot (the 17 BOOM files are all solo).
- Confirm or correct the Lionne labels: `73_02560` is used as the ID portrait, `73_03032` as a dark-jersey solo, `73_03856` as the dark solo lead; no Lionne group frame exists in the folder.
- Confirm the WACKY poster should stay as the Lionne case/event image and in the career strip, and that the poster is also in the Lionne archive/gallery as appropriate.
- Confirm whether the 28 new portraits should stay in the `/about` portrait grid despite the full-page weight increase (there is no speed target in this pass).
- Confirm whether the originals should remain publicly reachable at `/photos/<name>.jpg` as the largest `srcset` source, or later be archived elsewhere and kept only as provenance.
- Confirm the grouping order (Lionne, Abaddon, BOOM in the portrait archive) and that the old placeholder entries remain after the new ones as fallback.

## Model

Built by Buffy (Freebuff coding agent). The session does not expose an underlying model identifier.
