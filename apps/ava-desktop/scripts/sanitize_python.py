#!/usr/bin/env python3
"""Sanitize the copied FCC Python tree so it is relocatable and never writes.

- drop __pycache__ / *.pyc (bytecode is disabled at runtime too)
- drop .pth lines that point at absolute build paths (workspace, /home, C:\\)
- drop editable-install finder files that point at the repository
- drop the huge test / tkinter / ensurepip standard-library folders
"""

import os
import shutil
import sys


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: sanitize_python.py <fcc-dir>", file=sys.stderr)
        return 2
    root = sys.argv[1]
    removed = 0
    for dirpath, dirnames, filenames in os.walk(root, topdown=True):
        for name in list(dirnames):
            if name == "__pycache__":
                shutil.rmtree(os.path.join(dirpath, name), ignore_errors=True)
                dirnames.remove(name)
                removed += 1
        for name in filenames:
            path = os.path.join(dirpath, name)
            if name.endswith(".pyc") or name.endswith(".pyo"):
                os.remove(path)
                removed += 1
                continue
            if name.endswith(".pth"):
                with open(path, "r", encoding="utf-8", errors="replace") as fh:
                    lines = fh.readlines()
                kept = []
                for line in lines:
                    stripped = line.strip()
                    if not stripped or stripped.startswith("#"):
                        kept.append(line)
                        continue
                    low = stripped.lower()
                    bad = (
                        "workspace" in low
                        or "/home/" in low
                        or "c:\\" in low
                        or "\\users\\" in low
                        or "vendor/free-claude-code" in low
                        or "apps/ava-desktop" in low
                        or "fcc-venv" in low
                    )
                    if bad:
                        removed += 1
                        continue
                    kept.append(line)
                if len(kept) != len(lines):
                    with open(path, "w", encoding="utf-8") as fh:
                        fh.writelines(kept)
            if name.startswith("__editable__") and name.endswith(".pth"):
                os.remove(path)
                removed += 1
    # The FCC desktop tray adapter (Pillow / pystray / pyobjc) is not used:
    # FCC runs headless under the desktop app, which draws its own tray.
    sp = os.path.join(root, "site-packages")
    if os.path.isdir(sp):
        for name in os.listdir(sp):
            low = name.lower()
            if low == "pil" or low.startswith(("pillow", "pystray", "pyobjc")):
                target = os.path.join(sp, name)
                if os.path.isdir(target):
                    shutil.rmtree(target, ignore_errors=True)
                else:
                    os.remove(target)
                removed += 1
    # Prune standard-library pieces no runtime path needs.
    lib_dir = os.path.join(root, "python", "lib")
    stdlibs = []
    if os.path.isdir(lib_dir):
        for name in os.listdir(lib_dir):
            if name.startswith("python3."):
                stdlibs.append(os.path.join(lib_dir, name))
    # Windows puts the standard library under python/Lib.
    win_lib = os.path.join(root, "python", "Lib")
    if os.path.isdir(win_lib):
        stdlibs.append(win_lib)
    for stdlib in stdlibs:
        for piece in ["test", "idlelib", "tkinter", "turtledemo", "ensurepip"]:
            target = os.path.join(stdlib, piece)
            if os.path.isdir(target):
                shutil.rmtree(target, ignore_errors=True)
                removed += 1
    for rel in ["python/share", "python/include"]:
        target = os.path.join(root, rel)
        if os.path.isdir(target):
            shutil.rmtree(target, ignore_errors=True)
            removed += 1
    # A .pth that contains only the editable finder can be removed entirely;
    # ensure no file in the tree mentions the build runner's home.
    print(f"sanitize_python: removed {removed} caches/paths from {root}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
