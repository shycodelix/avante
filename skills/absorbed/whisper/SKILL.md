---
name: whisper
description: Local speech-to-text for voice notes and reel captions with whisper.cpp, no paid API.
source: https://github.com/openai/whisper
commit: 86098128c0b4f24f0e2aa2994de830614b474227
licence: MIT
---
# Local whisper

Use when a voice note or reel needs a transcript or caption cues.

- Use `scripts/whisper-worker.mjs` with a local whisper.cpp binary and a small ggml/base model file.
- Keep the audio, model and output paths local; the worker makes no network request and reads no API key.
- Output SRT or VTT cues; split long segments at a readable character limit and keep cue times monotonic.
- Keep a plain-text transcript beside the cues for search and notes.
- Do not commit the model weights; record the model name and local path in the notes.
- If the binary or model is absent, say so plainly and do not fall back to a paid service.

Adapted from openai/whisper (MIT) at commit 86098128; rules and conversion only, no model weights.
