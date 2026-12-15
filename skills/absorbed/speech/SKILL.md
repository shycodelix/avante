---
name: speech
description: Pick a voice and write a clean TTS script for narration, prompts or accessibility reads.
source: https://github.com/openai/skills
commit: 49f948faa9258a0c61caceaf225e179651397431
licence: Apache-2.0
---
# Speech

Use when text must become spoken audio: narration, voiceover, IVR prompt or accessibility read.

- Write for the ear: short sentences, one idea per line, numbers and names spelled how they should sound.
- Pick a voice by job: clear narrator, warm explainer, bright promo or calm system voice.
- State pace, pauses and emphasis with simple markup; do not over-direct a synthetic voice.
- Keep a script file beside the audio so the take can be re-recorded or translated.
- Use a local/free TTS engine by default. Do not require a paid API key or create a custom voice.
- Check loudness, silence at the ends and pronunciation of proper names before publishing.
- Record the engine, voice id and licence in the asset notes.

Adapted from openai/skills speech (Apache-2.0) at commit 49f948fa; paid API calls skipped, voice and script rules kept.
