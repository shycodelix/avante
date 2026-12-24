#!/usr/bin/env python3
"""Capture a Linux installed-artifact receipt; this is not a publication tool."""
import hashlib
import json
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys

RES = Path("/usr/lib/ava-desktop/resources")
RELEASE = "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1"
ASSETS = {
    "ffmpeg-linux-x64.gz": "bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa",
    "ffmpeg-linux-x64": "e7e7fb30477f717e6f55f9180a70386c62677ef8a4d4d1a5d948f4098aa3eb99",
    "linux-x64.README": "72f4b1b06d419d22ace6e7cc75f06826f90737345aa0b1736158929f4aacc537",
    "linux-x64.LICENSE": "8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903",
}
RECEIPT = "ffmpeg-provenance.json"


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def checked(path, expected):
    if path.is_symlink() or not path.is_file() or sha256(path) != expected:
        raise ValueError(f"R-438: missing or mismatched artifact {path.name}")
    return {"sha256": expected, "bytes": path.stat().st_size}


def run(*args):
    # All commands are fixed by this test harness. No inherited credentials,
    # provider, shell, network, or user-supplied executable.
    return subprocess.run(
        args, env={"PATH": "/usr/bin:/bin", "HOME": "/home/tester", "LC_ALL": "C"},
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
        check=True, timeout=30,
    ).stdout


def require_manifest(manifest, rel, digest, size):
    matches = [entry for entry in manifest["files"] if entry["path"] == rel]
    if len(matches) != 1 or matches[0]["sha256"] != digest or matches[0]["bytes"] != size or matches[0]["required"] is not True:
        raise ValueError(f"R-438: missing or mismatched bundle manifest entry {rel}")


def producer_reported_build(readme):
    # Only build/version/compiler/linked library fields; never treat unrelated
    # README prose as an instruction or print contact/payment information.
    details = {}
    for line in readme.splitlines():
        key, sep, value = line.strip().partition(":")
        if sep and re.fullmatch(r"(build|version|gcc|yasm|nasm|lib[a-z0-9_-]+)", key):
            if key in details:
                raise ValueError("R-438: ambiguous producer README field")
            details[key] = value.strip()
    return details


def source_hold():
    # This producer index is not proof of corresponding source. The archived
    # release note and binary stamp establish identity, not the matching
    # source/patch/build scripts for every linked component.
    return {
        "status": "unresolved",
        "matching_source_verified": False,
        "source_access_directions": None,
        "reason": "Exact corresponding FFmpeg and linked component sources, patches and build scripts are not verified against this executable.",
        "investigation_links": {
            "tagged_repackager": "https://github.com/eugeneware/ffmpeg-static/blob/b6.1.1/download-binaries/index.sh",
            "producer": "https://johnvansickle.com/ffmpeg/",
            "producer_source_index_candidate": "https://johnvansickle.com/ffmpeg/release-source/",
            "ffmpeg_core_only": "https://ffmpeg.org/download.html",
        },
    }


def capture(installer, out):
    # The installer must be the exact read-only artifact used in the first
    # container; the installed files come from its isolated second container.
    if installer.name != "ava-desktop-linux.deb" or not installer.is_file() or installer.is_symlink():
        raise ValueError("R-438: expected the actual Linux .deb artifact")
    if platform.machine() != "x86_64" or run("dpkg-deb", "-f", str(installer), "Architecture").strip() != "amd64":
        raise ValueError("R-438: Linux x86_64 only")
    installed_arch = run("dpkg-query", "-W", "-f=${Architecture}", "ava-desktop").strip()
    package_version = run("dpkg-deb", "-f", str(installer), "Version").strip()
    installed_version = run("dpkg-query", "-W", "-f=${Version}", "ava-desktop").strip()
    if installed_arch != "amd64" or not package_version or installed_version != package_version:
        raise ValueError("R-438: installed package does not match artifact identity")

    manifest = json.loads((RES / "bundle.manifest.json").read_text())
    if manifest.get("platform") != "linux":
        raise ValueError("R-438: expected installed Linux resource manifest")
    binary = RES / "bin/ffmpeg"
    binary_info = checked(binary, ASSETS["ffmpeg-linux-x64"])
    require_manifest(manifest, "bin/ffmpeg", binary_info["sha256"], binary_info["bytes"])
    # These are the exact upstream release asset bytes, not today's producer
    # notes. The release tag is the repackager's label, never the version stamp.
    upstream_files = {}
    for asset in ("linux-x64.README", "linux-x64.LICENSE"):
        rel = "licenses/ffmpeg-" + asset
        path = RES / rel
        info = checked(path, ASSETS[asset])
        require_manifest(manifest, rel, info["sha256"], info["bytes"])
        artifact_name = "ffmpeg-" + asset
        shutil.copyfile(path, out / artifact_name)
        upstream_files[asset] = {**info, "installed_path": rel, "receipt_file": artifact_name}
    notice = RES / "licenses/ffmpeg.LICENSE"
    if not notice.is_file() or notice.stat().st_size == 0:
        raise ValueError("R-438: existing bundled FFmpeg licence missing")
    require_manifest(manifest, "licenses/ffmpeg.LICENSE", sha256(notice), notice.stat().st_size)

    version = run(str(binary), "-version")
    buildconf = run(str(binary), "-buildconf")
    first = version.splitlines()[0] if version else ""
    if not first.startswith("ffmpeg version ") or len(first.split()) < 3 or "--enable-libx264" not in buildconf:
        raise ValueError("R-438: incomplete installed version/configure evidence")

    readme = (out / upstream_files["linux-x64.README"]["receipt_file"]).read_text(encoding="utf-8")
    reported = producer_reported_build(readme)
    stamp = first.split()[2]
    reported_version = reported.get("version")
    receipt = {
        "schema": 1,
        "target": "linux-x86_64",
        "installer": {
            "name": installer.name, "sha256": sha256(installer),
            "bytes": installer.stat().st_size, "architecture": installed_arch,
            "version": installed_version,
        },
        "executable": {
            **binary_info, "installed_path": "bin/ffmpeg",
            "version_output": version, "buildconf_output": buildconf,
        },
        "bundle_manifest_sha256": sha256(RES / "bundle.manifest.json"),
        "upstream_release": {
            "repackager_tag": "b6.1.1",
            "assets": {name: {"url": f"{RELEASE}/{name}", "sha256": digest,
                              "evidence": "stage-pin" if name.endswith(".gz") else "installed-byte-match"}
                       for name, digest in ASSETS.items()},
            "archived_notes": upstream_files,
            "producer_reported_build": reported,
            "producer_version_matches_stamp": bool(reported_version and stamp in (reported_version, reported_version + "-static")),
        },
        "installed_license_sha256": sha256(notice),
        "corresponding_source": source_hold(),
        "public_release_ready": False,
    }
    temp_receipt = out / (RECEIPT + ".tmp")
    temp_receipt.write_text(json.dumps(receipt, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    temp_receipt.replace(out / RECEIPT)
    print("R-438 installed FFmpeg:", first)
    print("R-438 build configuration:\n" + buildconf.rstrip())
    print("R-438 archived producer build fields:", json.dumps(reported, sort_keys=True))
    print("R-438 producer_version_matches_stamp=" + str(receipt["upstream_release"]["producer_version_matches_stamp"]).lower())
    print(f"R-438 executable sha256={binary_info['sha256']} installer sha256={receipt['installer']['sha256']} arch={installed_arch}")
    print("R-438 source_status=unresolved public_release_ready=false")
    return receipt


def require_source_ready(path):
    # There is intentionally no success path yet. Accepting a rewritten status
    # in a JSON file would not verify matching source. A new reviewed source
    # mapping and verification procedure must replace this release hold.
    receipt = json.loads(path.read_text())
    if not isinstance(receipt, dict):
        raise ValueError("R-438: malformed provenance receipt")
    source = receipt.get("corresponding_source", {})
    if (not isinstance(source, dict) or type(receipt.get("schema")) is not int or receipt.get("schema") != 1 or receipt.get("target") != "linux-x86_64"
            or receipt.get("public_release_ready") is not False
            or source.get("status") != "unresolved"
            or source.get("matching_source_verified") is not False
            or source.get("source_access_directions") is not None):
        raise ValueError("R-438: invalid or unreviewed provenance receipt; publication refused")
    print("R-438: public release HOLD; exact corresponding source unresolved", file=sys.stderr)
    return 3


def main(argv):
    try:
        if len(argv) == 2 and argv[0] == "--require-source-ready":
            return require_source_ready(Path(argv[1]))
        if len(argv) != 2:
            raise ValueError("usage: ffmpeg_linux_provenance.py <installer> <out> | --require-source-ready <receipt>")
        capture(Path(argv[0]), Path(argv[1]))
        return 0
    except (ValueError, OSError, KeyError, TypeError, subprocess.SubprocessError) as exc:
        print(str(exc), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
