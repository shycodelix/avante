---
name: video-editing
description: Edit a video through clipfarm and ffmpeg: cut or trim, auto-clip, captions, vertical reframe, audio cleanup, thumbnails and export presets.
licence: MIT
source: avante
---
# Video editing

Use when the user asks to edit a video, cut a clip from one, add captions or
subtitles, reframe vertical, clean the audio, grab a thumbnail or export with a
preset. Commands: `/edit`, `/clip`, `/captions`, `/reframe`, `/status`, `/cancel`
and plain words such as "edit this video", "cut a clip from this", "add captions".

## Exact cuts and follow-ups

Named times, follow-ups on the last edit and "remove dead air" are rendered as
asked. They never go to the highlight picker.

- "Cut 00:18 to 00:42, clean up the audio and add readable captions." Captions
  need the words: attach an SRT or WebVTT file, or have whisper.cpp set up. Do
  not write captions from memory or guess what was said.
- "Make cut 2 slightly shorter and export that version." Exports cut 2 only.
- "Create a square and horizontal alternate from the selected cut."
- "Use this brand kit and make another version of the previous edit." Attach the
  kit as JSON: `name`, `text`, `outline` and `highlight` colours, `font`,
  `caption_style`, `aspect`, `loudness_lufs`. A logo is not supported yet.
- "Make a polished launch teaser; show the plan before exporting." Read the
  reasons back with the plan. Offer to add a transcript so no line is cut short.
- Music, titles, logos, transitions and other effects are not supported yet. The
  answer says which were left out; repeat that.
- "Plan only" or "show the plan before exporting" answers with the plan and
  writes nothing.

Report what the receipt measured, including "found 2 of the 3 clips" and "no
transcript to check words against". If a request is refused, pass on the reason
it gives; do not swap in a different cut. Details: `docs/video-editing.md`.

## How the engine runs a highlight job

Every surface (Telegram, Desktop OS, CLI, API) reaches `handleVideoRequest` in
`packages/avante-engine-sdk/src/video-edit.js`, which queues one job:

1. `clipfarm ingest <file or url> --niche <n> --platform <p> --clips <n> --json`
   — ingest, VAD silence detection, scene cuts, local whisper transcription when
   a model exists, scoring and caption grouping.
2. `clipfarm refine <project> 1 "<instruction>"` — plain-English ops (duration,
   trim, tighter, captions on/off, vertical/horizontal, fillers).
3. `clipfarm export <project> 1 --rendered --quality <high|balanced|small>
   --aspect <9:16|16:9|1:1> --out <file>` — burned-in captions via libass,
   subject-aware crop, H.264/AAC, loudness normalised to -14 LUFS, faststart;
   an `.srt` sidecar travels beside it.
4. Optional `clipfarm frame <project> 1 --at 0 --out <thumb.png>` for a
   thumbnail, and `ffmpeg -af highpass=f=80,afftdn,loudnorm=…` for audio cleanup.

`clipfarm` is vendored whole at `vendor/clipfarm` (MIT, own Cargo workspace);
FFmpeg is a separate GPL executable, never linked into the engine build.

## Creator strategy before editing

For an explicit evidence-backed strategy draft, the local Ava CLI uses
`/research draft <JSON>`; see `docs/absorb-youtube-research.md` for the bounded
schema. This returns a draft from supplied observations, not a Clipfarm job,
live research claim, growth prediction or permission to publish. Normal
`/research` still refuses when TubeLab data is not connected. Keep planning
separate from media mutation, and do not infer metrics or paid services.

## Rules

- A request with no file or link asks for one in one line: "send the video
  file or a link and I'll edit it."
- A finished edit returns the file plus a one-line note of what was done.
- A failure says plainly what went wrong; a cancelled job never writes an
  output file.
- No paid pack, no Remotion (commercial licence), no licence-barred tool.
