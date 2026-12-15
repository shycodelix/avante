#!/usr/bin/env python3
"""Write bundle.manifest.json for a staged resources folder.

Every file is recorded with its relative path, byte size and sha256. The Rust
doctor and the installer smoke tests verify this manifest from the install
folder alone, which is how "every runtime dependency is inside the installer"
becomes a check rather than a claim.
"""

import hashlib
import json
import os
import sys

APP_VERSION = "0.1.0"


def sha256_file(path: str) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(1024 * 128), b""):
            digest.update(block)
    return digest.hexdigest()


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: write_manifest.py <resources-dir> <platform>", file=sys.stderr)
        return 2
    root, platform = sys.argv[1], sys.argv[2]
    files = []
    for dirpath, _dirnames, filenames in os.walk(root):
        for name in sorted(filenames):
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            if rel == "bundle.manifest.json":
                continue
            if "bundle.manifest.json.tmp" in rel:
                continue
            files.append(
                {
                    "path": rel,
                    "sha256": sha256_file(full),
                    "bytes": os.path.getsize(full),
                    "required": True,
                }
            )
    files.sort(key=lambda f: f["path"])
    manifest = {
        "version": 1,
        "platform": platform,
        "app": "ava-desktop",
        "appVersion": APP_VERSION,
        "files": files,
    }
    target = os.path.join(root, "bundle.manifest.json")
    with open(target, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, sort_keys=True)
        fh.write("\n")
    total = sum(f["bytes"] for f in files)
    print(f"bundle manifest: {len(files)} files, {total} bytes -> {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
