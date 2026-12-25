# Ava Clipfarm: opt-in launch teaser brief (R-487)

Ava's existing `node scripts/ava-video.mjs brief <brief.json>` accepts an explicit
`recipe: "launch-teaser"` alongside the ordinary creator-brief inputs. This is
an original editorial draft, not an edit, rendered asset, export, or receipt.
The existing default brief and ordinary explicit edit paths are unchanged.

The supplied public [captioned reference](https://www.instagram.com/reel/DgrNN8aPHGM/embed/captioned/)
identifies a fast-paced launch edit and says its facts were not checked.
Only the caption and static poster were reviewed, not playback or audio.
The reference motivates a compact focal title, contrasting shots, selective
original title motion, negative space, and a readable final hold. Neither
timing nor transition claims are measured from the reel. No reference
media, music, mark, artwork, exact layout or text is copied or fetched.

## Explicit input

In the existing grounded creator brief JSON:

- Supply `recipe: "launch-teaser"`, `media.asset` (absolute local path) and
  `media.authorization: "authorized-local"`; the offline fixture alternative is
  `fixture://...` with `"synthetic-fixture"`. These are caller declarations,
  not independent access or rights verification. Public URLs are not source.
- Supply a stable `cut.id`, `cut.start`, `cut.end`, finite source and target
  durations; an actual source excerpt in the effective output must support
  the topic and factual titles. No target longer than the selected cut.
- Supply `launchTeaser.fps` as 24, 25, 30, 50 or 60. Frame numbers below refer
  to a grid of **source seconds at the proposed output cadence**, not
  decoded source frames. Every shot has a unique `id`, the same `asset`
  and `clipId`, integer `sourceStartFrame`/`sourceEndFrame` and a distinct
  original `visualCue` supplied by the caller. The shots partition the effective
  contiguous cut with no gaps/reorder/retime/overlap. For a 4s output at 30fps
  from source seconds 20–24, an example is [600,630), [630,645), [645,660),
  [660,720). The hook is at most one second, contrast shots shorter, and
  final hold at least one second. Cues are not verified visual observations.
- Supply `thumbnail.asset`, `thumbnail.clipId`, `thumbnail.shotId`,
  `thumbnail.sourceTime` and explicit `timeAxis` (`source` or `clip`).
  The frame must stay within both the selected effective cut and named shot,
  including the native millisecond seek boundary.
- Supply `launchTeaser.cta: { "text": "Learn more", "evidence": "creative" }`
  (one of three neutral creative calls to action), or `"evidence": "source"`
  with complete supported wording or an explicit editorial frame. The same
  six-word/42-character bound applies to the CTA and focal overlay. No
  export path is accepted for this recipe.

The result carries the original source/clip/shot identities, exact integer
frame spans and proposed hard cuts, selective title entrance and stable
CTA hold. The ordinary evidence-grounded beats remain editorial suggestions.
Caption rendering, visual cue quality, motion, CTA performance, audience
distribution and launch outcomes are not verified by a draft. In-memory EDL
review/undo/redo is separate from native persistence or media rendering.

Explicit `reference only` or `inspiration-only` video requests return a draft
with zero runnable steps, no ingest source, queue jobs, processing, output
files or posting. The pointer is reference metadata only. Supply separately
authorized local media and explicit edit approval before actual execution.
The CLI reads only the supplied brief JSON for this pure brief and does not
instantiate the runner or read/mutate the persistent job/history store.

Offline proof: `node --test scripts/test-video-brief.mjs`. Synthetic original
silent color-card descriptors are used; no real media or model is needed.
No new dependency. Hosted/native installed export and rendered overlays
are separate, unproven gates.
