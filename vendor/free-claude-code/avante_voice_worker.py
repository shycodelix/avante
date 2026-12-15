#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-only
# Copyright (C) 2026 the Free Claude Code authors and the Avante Engine authors.
#
# This worker is part of the vendored Free Claude Code tree and is AGPL-3.0-only,
# like the rest of vendor/free-claude-code. It is not MIT engine code.
#
# Read one voice note with FCC's own local Whisper service and print one JSON
# line: {"ok": true, "text": "..."} or {"ok": false, "error": "..."}.
# It never sends a message and never prints a key.

from __future__ import annotations

import asyncio
import json
import os
import sys
from pathlib import Path

from free_claude_code.messaging.transcription import TranscriptionService


def _error_name(exc: BaseException) -> str:
    if isinstance(exc, ImportError):
        return "local Whisper is not installed; run: uv sync --project vendor/free-claude-code --extra voice_local"
    return f"{type(exc).__name__}: {str(exc)[:160]}"


async def _run(path: Path) -> dict[str, object]:
    service = TranscriptionService(
        model=os.environ.get("WHISPER_MODEL", "base"),
        device=os.environ.get("WHISPER_DEVICE", "cpu"),
        huggingface_api_key=os.environ.get("HUGGINGFACE_API_KEY") or None,
    )
    try:
        text = await service.transcribe(path)
        return {"ok": True, "text": text}
    finally:
        await service.close()


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(json.dumps({"ok": False, "error": "usage: avante_voice_worker.py <audio-file>"}))
        return 2
    path = Path(argv[1])
    if not path.is_file():
        print(json.dumps({"ok": False, "error": "audio file not found"}))
        return 2
    try:
        result = asyncio.run(_run(path))
    except BaseException as exc:  # noqa: BLE001 - one JSON line is the contract
        result = {"ok": False, "error": _error_name(exc)}
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
