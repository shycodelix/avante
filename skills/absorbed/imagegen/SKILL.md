---
name: imagegen
description: Build a clear image-generation prompt and handle the bitmap output as a local asset.
source: https://github.com/openai/skills
commit: 49f948faa9258a0c61caceaf225e179651397431
licence: Apache-2.0
---
# Image generation

Use when a task needs a new bitmap asset: photo, illustration, texture, sprite, mockup or cutout.

- Write the brief in order: subject, setting, composition, light, style, palette, aspect ratio, what to avoid.
- Name the use and the slot so the output is not a generic stock image.
- Keep one visual idea per image. Do not ask for text in the image unless the image tool is good at text.
- State dimensions and transparent-background needs before generating.
- Handle the output locally: save under the project's asset folder, record its source/licence, and check it at native resolution.
- Never put an API key or a paid generation URL in the repository.
- For repo-native UI or icons, use code/SVG first; use imagegen only for bitmap material.

Adapted from openai/skills imagegen (Apache-2.0) at commit 49f948fa; prompt and output rules only.
