# Ava Clipfarm: source-isolated series design kits (R-488)

## Source study and scope

Both full Instagram profiles required login; the public [studio](https://www.instagram.com/metromedia.house/embed/) and [editing account](https://www.instagram.com/editbymmh/embed/) profile embeds identify Metro Media House and Metro Media House Edits. Six numbered 03–08 After Effects lesson covers show a repeatable title/episode/layout family. Individual lesson captions/links were not reachable. Five public captioned embeds supplied static design evidence:

- [Dax0R-atz8d](https://www.instagram.com/reel/Dax0R-atz8d/embed/captioned/): dark desaturated composition, warm portrait inset, focal large number and smaller context; caption argues for ongoing distribution rather than a single viral launch.
- [Dgks-ZTIi4_](https://www.instagram.com/reel/Dgks-ZTIi4_/embed/captioned/): oversized dark typography and one bright focal object/shape; caption discusses owned distribution.
- [DgseSddIpQy](https://www.instagram.com/reel/DgseSddIpQy/embed/captioned/): macro texture and small text against a concentrated subject; caption discusses audience attachment.
- [De4q8RtoL29](https://www.instagram.com/reel/De4q8RtoL29/embed/captioned/): monochrome portrait; caption uses origin, setback, problem, solution and payoff plus an explicit sponsor disclosure.
- [DM5EqooNNOP](https://www.instagram.com/reel/DM5EqooNNOP/embed/captioned/): large product name, smaller supporting text and restrained emphasis; caption discusses positioning.

[Official studio](https://metromediahouse.co/) distinguishes launch, distribution and post-production; [founder self-identification](https://whysaksham.substack.com/p/baka-breakthroughs-ep-2) and [founder reference-to-original discussion](https://www.linkedin.com/posts/whysaksham_ive-copied-content-from-my-competitors-for-activity-7479866924391219202-zVec) support studying general design patterns rather than duplicating finished frames. No clips/audio played or downloaded, no source metrics/factual claims independently verified, no inferred animation timing, sound effects or transitions. No protected content or exact visual composition is imported.

## Contract

Run `node scripts/ava-video.mjs brief <series.json>`. The explicit top-level recipe `series-kit` accepts an object with:

- `seriesKit`: lowercase ASCII `seriesId`, `brandId`, integer version 1–9999; optional opaque hex `palette` (foreground, background, decorative accent), `typeFamily` (sans, serif, mono), optional `layouts` (9:16, 16:9). Omit palette/font to get neutral original proposals.
- `episodes`: 2–8 objects, each with distinct lowercase ASCII episode ID, integer episode number 1–9999, aspect, and ordinary creator `brief`. Each brief names a distinct media ID and supplied authorized-local or synthetic-fixture asset; every transcript row carries matching assetId/asset; thumbnail belongs to same source. The existing cut, effective target window, transcript, title, thumbnail and EDL validation remain authoritative. Nested recipes and export paths fail closed.
- `packaging` optional: headline (default existing grounded title), context (optional exact supplied excerpt or source-backed fixed editorial hypothesis), sponsor (unknown/none/paid; paid requires explicit name and matching "Paid sponsorship: [name]" disclosure). All factual wording is tied to complete evidence in the episode's effective cut; labels make clear supplied evidence is not independently verified. Unknown sponsor is not silently reported as none.
- `calendar` optional draft-only R400 context: day 1–28, exact episode topic and the single matching assetId. No new scheduling, distribution, posting or auto-sync.

The response returns a per-request seriesKit with stable proposed tokens and distinct episode brief/packaging. Layout coordinates are normalized integer 0–1000, fixed versioned aspect-safe rectangles for episode, hero, headline, context, captions and disclosure, pairwise nonoverlapping and positive bounded dimensions. Optional overrides are checked; text panels are explicitly opaque solid and foreground/background computed relative luminance contrast must be at least 4.5:1. Decorative accent never sets text contrast. Captions are a reserved slot only, not created/rendered captions. No guarantee of actual glyph sizing, visual appearance, platform-safe overlays or accessibility compliance without rendered evaluation.

Repeated calls are deterministic on the same inputs; duplicate IDs/numbers and media IDs/paths are rejected **only within the request**. The API intentionally does not read sources, verify bytes or rights, store a series registry, or prove identity across independent calls. Evidence tags and sponsor declarations are user-supplied; cannot prove a caller's transcript is true or its file aliases distinct. Source/thumbnail/EDL visibility, claims, and metrics are not inferred from reference posts. No model, provider, new dependency, standalone Clipfarm, queue, render, upload, publish, storage or paid call. R487/R490 launch recipes and ordinary creator briefs remain unchanged.

## Proof

Actual Node v24.24.0, `node --test scripts/test-video-brief.mjs` on exact master source plus R488 tests: 34/42 passed and eight named R488 tests failed, then all 42 passed after implementation (SDK and embedded, paired deterministic drafts with synthetic descriptors, both aspect ratios, neutral and invalid token/geometry checks, source-isolated and unsupported/truncated claims, explicit disclosure, duplicate-vs-distinct identities, actual CLI with two distinct authorized-local synthetic files and fresh/corrupt job/home files; no source bytes or job history changed). Source/thumbnail identity and text origin are proposals only. No speed, rendering, hosted or installed release proof.
