---
name: rea-video
description: Plan and build a short reel from a transcript, beat sheet and reusable edit recipe.
source: https://github.com/JuneYaooo/rea-video
commit: db44e3a1490b46250e48dd54df1d7ddc0d386e8b
licence: Apache-2.0
---
# Rea video (clipfarm)

Use when clipfarm needs a fast reel: hook, beats, captions and a repeatable recipe.

- Read the transcript and mark the hook in the first two seconds.
- Build a beat sheet: line, time, visual, caption, sound cue. Keep the reel under the platform limit.
- Pick one edit recipe from the library: talking head, screen demo, montage or caption-led.
- Generate local captions with the whisper worker; keep SRT alongside the project.
- Check the recipe in a preview: readable captions, safe margins, loudness and cut rhythm.
- Store the recipe with its parameters so the next reel is faster and consistent.
- Do not pull in a paid template or a non-free runtime.

Adapted from JuneYaooo/rea-video (Apache-2.0) at commit db44e3a1; recipe and beat-sheet rules only.
