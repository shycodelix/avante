# Ava Clipfarm: opt-in speech-lock draft (R-494)

Use the existing offline `node scripts/ava-video.mjs brief <brief.json>`
entry point with `recipe: "speech-lock"` on Node 22+ with built-in SHA-256.
The ordinary SDK/browser brief entry remains synchronous and unchanged; the
speech-lock recipe refuses runtimes without the local digest capability.
There is no browser speech-lock rollout. This recipe is **a proposal only**,
not an edit, a source-file reader, speech recognition, a rendering action or
independent proof of audio equality. It requires the caller to supply the
source SHA-256 and explicitly attest that the supplied transcript is reviewed
and complete for the selected half-open source interval. It does not inspect
the source bytes or decide whether the attestation is true. Unknown or
incomplete evidence cannot be presented as speech preservation.

Example (fictional supplied speech and synthetic asset identifier; replace
the example digest with the actual authorized source's digest):

```json
{
  "recipe": "speech-lock",
  "media": {
    "asset": "fixture://original-cards.ppm",
    "authorization": "synthetic-fixture",
    "sourceId": "cards",
    "clipId": "take-one",
    "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
  },
  "sourceDurationMs": 2500,
  "cut": {"startMs": 500, "endMs": 1500},
  "transcript": {
    "sourceId": "cards",
    "clipId": "take-one",
    "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "reviewed": true,
    "complete": true,
    "cues": [
      {"id": "c1", "startMs": 500, "endMs": 1500, "tokens": [
        {"id": "t1", "startMs": 500, "endMs": 900, "text": "Not"},
        {"id": "t2", "startMs": 900, "endMs": 1500, "text": "blue."}
      ]}
    ]
  },
  "proposal": {
    "sourceId": "cards",
    "clipId": "take-one",
    "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "visual": "framing-and-grade",
    "audio": {
      "mode": "unchanged",
      "sourceStartMs": 500, "sourceEndMs": 1500,
      "timelineStartMs": 0, "timelineEndMs": 1000
    },
    "captions": [
      {"id": "c1", "startMs": 500, "endMs": 1500,
       "tokenIds": ["t1", "t2"], "text": "Not\nblue."}
    ]
  }
}
```

- Supply an absolute local asset path with `authorization: "authorized-local"`
  or a `fixture://` identifier with `"synthetic-fixture"`. Source identity,
  clip ID and lowercase SHA-256 must match across all three records.
- All times are whole milliseconds, at most 24h; fractional milliseconds are
  refused (never silently quantized). 1–256 cues with up to 4096 tokens total
  must already be chronological, ID-unique and non-overlapping. First and last
  cues must align with the cut edges; tokens must span their own cue edges.
  Internal gaps are permitted as caller-attested silence. Do not sort, trim,
  shorten or synthesize omitted words.
- Every caption must preserve its cue ID, source time and ordered token IDs.
  Its text must equal the ordered literal tokens joined by one ASCII space,
  allowing only ASCII spaces, tabs, CR and LF for layout wrapping. Preserve
  punctuation, case, negation, repeated tokens, Unicode codepoints and
  diacritics. Translation and independent audio verification are not supported
  by this recipe. This is a caption sequence comparison, not emitted SRT/VTT.
- The one unchanged-audio span is the selected interval mapped to a timeline
  starting at zero. Choose `framing`, `grade`, `layout` or
  `framing-and-grade` for a visual-only storyboard/EDL proposal. No music,
  retiming, audio filters, dubbing, posting, export path or unknown directives.
  Separate audio/export work would require fresh authorization and independent
  verification of decoded source/output audio across the exact selected span.
- Both SHA-256 receipts use UTF-8 JSON.stringify on canonical key-ordered
  data. Transcript receipt hashes `{schema:"speech-lock-transcript-v1",
  source, reviewed:true, complete:true, cues}`. Manifest receipt hashes
  `{schema:"speech-lock-draft-v1", transcriptSha256, audio, captions, visual}`.
  They bind the supplied identity/selection/transcript and proposed layout;
  not authenticity, provenance rights, actual audio samples or source bytes.

Offline proof: `node --test scripts/test-video-brief.mjs`. The explicit
recipe rejects malformed and altered supplied evidence before generic
creator-brief handling; unrelated briefs, launch teasers, series kits and
R410 draft guards retain their existing paths.

