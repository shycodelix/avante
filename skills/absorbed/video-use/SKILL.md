---
name: video-use
description: Edit a real clip by inspecting frames, cutting to the transcript and checking the result.
source: https://github.com/browser-use/video-use
commit: 43cfc566833548093455c9d4a46bd69913b7e552
licence: MIT
---
# Video use (clipfarm)

Use when clipfarm must cut a long recording into short, useful clips.

- Inventory the source first: duration, resolution, frame rate, audio and existing captions.
- Transcribe locally (whisper worker) and read the transcript before choosing cuts.
- Pick moments by what is said and what is shown; write a one-line reason for each cut.
- Cut on word boundaries or action beats; keep a short lead-in and tail.
- Reframe for 9:16 only after the cut is right; check speaker framing and caption safe area.
- Render a preview, inspect frames and audio at the start/end of each cut, then export.
- Keep the cut list (source in/out, caption, reason) as data beside the render.

Adapted from browser-use/video-use (MIT) at commit 43cfc566; workflow and rules only.
