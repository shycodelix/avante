#!/usr/bin/env python3
"""R-445 public source-offer check. Offline by default; --remote checks URLs."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

import ffmpeg_source_kit as kit

DESKTOP = Path(__file__).resolve().parent.parent
EXPECTED_DOC_URL = "https://github.com/shycodelix/avante/blob/master/apps/ava-desktop/docs/FFMPEG-SOURCE-OFFER.md"
EXPECTED = {
    "ffmpeg": {
        "version": "n7.1.6",
        "commit": "bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee",
        "tree": "1b7a172a670a09e280ab1e5f34b2c79ad02386c9",
        "archive": "ffmpeg.tar.gz",
        "license_file": "ffmpeg.COPYING.GPLv2",
        "license_path": "COPYING.GPLv2",
        "repository_url": "https://github.com/FFmpeg/FFmpeg",
    },
    "x264": {
        "commit": "31e19f92f00c7003fa115047ce50978bc98c3a0d",
        "tree": "898c5c5b3851a8736e44fcb69ccd2b29fd84a48f",
        "archive": "x264.tar.gz",
        "license_file": "x264.COPYING",
        "license_path": "COPYING",
        "repository_url": "https://code.videolan.org/videolan/x264",
    },
}
URL_FIELDS = {
    "ffmpeg": ("repository_url", "commit_url", "tag_url", "license_url", "legal_url"),
    "x264": ("repository_url", "commit_url", "mirror_url", "license_url"),
}
INSTALLED_FILES = [
    "licenses/ffmpeg.LICENSE",
    "licenses/x264.LICENSE",
    "licenses/ffmpeg-source-manifest.json",
    "licenses/ffmpeg-source-offer.json",
    "licenses/ffmpeg-source-offer.md",
]


def refused(message):
    raise ValueError(message)


def digest_bytes(data):
    return hashlib.sha256(data).hexdigest()


def verify(root=DESKTOP):
    desktop = Path(root)
    manifest = json.loads((desktop / "scripts/ffmpeg-source-manifest.json").read_text())
    offer = json.loads((desktop / "scripts/ffmpeg-source-offer.json").read_text())
    notices = (desktop / "THIRD_PARTY_NOTICES.md").read_text()
    doc = (desktop / "docs/FFMPEG-SOURCE-OFFER.md").read_text()

    if manifest.get("schema") != 1 or offer.get("schema") != 1:
        refused("unsupported schema")
    if manifest.get("public_release_ready") is not False or offer.get("public_release_ready") is not False:
        refused("public_release_ready must stay false")
    if manifest.get("distribution_review") != "pending":
        refused("manifest distribution review must stay pending")
    if offer.get("offer_document_url") != EXPECTED_DOC_URL:
        refused("offer document URL missing or changed")
    if manifest.get("source_offer", {}).get("document_url") != EXPECTED_DOC_URL:
        refused("manifest offer document URL missing or changed")
    if not doc or EXPECTED_DOC_URL not in doc:
        refused("offer document is missing its public URL")
    gate = offer.get("release_gate", "").lower()
    if "default" not in gate or "legacy" not in gate or "andy" not in gate:
        refused("release gate must keep default legacy staging open for Andy")
    analysis = offer.get("licence_analysis", {})
    for key, needle in (
        ("ffmpeg_upstream_licence", "LGPL-2.1-or-later"),
        ("built_ffmpeg_licence", "GPL-2.0-or-later"),
        ("x264_licence", "GPL-2.0-or-later"),
        ("combined_binary_licence", "GPL-2.0-or-later"),
        ("source_offer_scope", "no patches"),
    ):
        if needle not in str(analysis.get(key, "")):
            refused(f"licence analysis missing {key} ({needle})")

    required_urls, required_pins = set(), set()
    for source, expected in EXPECTED.items():
        m = manifest.get(source, {})
        o = offer.get("sources", {}).get(source, {})
        for key, value in expected.items():
            if m.get(key) != value or o.get(key) != value:
                refused(f"{source} {key} missing or differs from trusted pin")
        if m.get("archive_sha256") != kit.INPUTS[expected["archive"]]:
            refused(f"{source} archive pin missing or differs from trusted kit pin")
        if o.get("archive_sha256") != m.get("archive_sha256"):
            refused(f"{source} offer archive pin missing or differs from manifest")
        if m.get("license_sha256") != kit.INPUTS[expected["license_file"]]:
            refused(f"{source} licence pin missing or differs from trusted kit pin")
        if o.get("license_sha256") != m.get("license_sha256"):
            refused(f"{source} offer licence pin missing or differs from manifest")
        if m.get("license_spdx") != "GPL-2.0-or-later" or o.get("license_spdx") != "GPL-2.0-or-later":
            refused(f"{source} licence SPDX missing or wrong")
        for field in URL_FIELDS[source]:
            for label, item in (("manifest", m), ("offer", o)):
                value = item.get(field)
                if not isinstance(value, str) or not value.startswith("https://"):
                    refused(f"{source} {label} {field} URL missing or not HTTPS")
                if label == "manifest" and offer["sources"][source].get(field) != value:
                    refused(f"{source} {field} differs between manifest and offer")
            if source == "ffmpeg" and field == "repository_url" and m[field] != expected["repository_url"]:
                refused("ffmpeg repository URL changed")
            if source == "x264" and field == "repository_url" and m[field] != expected["repository_url"]:
                refused("x264 repository URL changed")
            required_urls.add(m[field])
        for field in ("commit_url", "license_url"):
            if expected["commit"] not in m[field]:
                refused(f"{source} {field} does not name the pinned commit")
        if o.get("installed_license") != f"licenses/{'ffmpeg' if source == 'ffmpeg' else 'x264'}.LICENSE":
            refused(f"{source} installed licence path missing or wrong")
        required_pins.update((expected["commit"], expected["tree"], m["archive_sha256"], m["license_sha256"]))
    if manifest.get("binary", {}).get("required_glibc") != "2.38":
        refused("pinned GLIBC symbol floor missing or changed")
    required_pins.add("2.38")

    build = offer.get("build", {})
    if build.get("patches") != "none":
        refused("build patches field missing or not none")
    for field, filename in (
        ("recipe_url", "build-ffmpeg-candidate.sh"),
        ("manifest_url", "ffmpeg-source-manifest.json"),
        ("offer_json_url", "ffmpeg-source-offer.json"),
    ):
        url = build.get(field)
        if not isinstance(url, str) or not url.startswith("https://github.com/shycodelix/avante/") or not url.endswith(filename):
            refused(f"build {field} URL missing or changed")
        required_urls.add(url)
    if offer.get("installed_files") != INSTALLED_FILES:
        refused("installed source offer file list missing or changed")
    if manifest.get("source_offer", {}).get("file") != "ffmpeg-source-offer.json":
        refused("manifest source offer file missing")
    if manifest.get("source_offer", {}).get("document") != "../docs/FFMPEG-SOURCE-OFFER.md":
        refused("manifest offer document path missing")
    if not (desktop / "docs/FFMPEG-SOURCE-OFFER.md").is_file():
        refused("source offer document is missing")

    notice_tokens = [
        *required_pins,
        "GPL-2.0-or-later", "LGPL-2.1-or-later", "FFMPEG-SOURCE-OFFER.md",
        *INSTALLED_FILES, EXPECTED_DOC_URL,
    ]
    for token in notice_tokens:
        if token not in notices:
            refused(f"THIRD_PARTY_NOTICES.md missing {token}")
    doc_tokens = [*required_urls, *required_pins, "GPL-2.0-or-later", "LGPL-2.1-or-later",
                  "GLIBC_2.38", "Ubuntu 24.04", "Ubuntu 22.04", "Debian 13", "Debian 12"]
    for token in doc_tokens:
        if token not in doc:
            refused(f"FFMPEG-SOURCE-OFFER.md missing {token}")
    return manifest, offer, doc


def remote_check(offer, doc):
    def fetch(url):
        request = urllib.request.Request(url, headers={"User-Agent": "R445-source-offer-check/1"})
        with urllib.request.urlopen(request, timeout=30) as response:
            if response.status != 200:
                refused(f"HTTP {response.status}: {url}")
            return response.read()
    checked = []
    for source in ("ffmpeg", "x264"):
        item = offer["sources"][source]
        for field in URL_FIELDS[source]:
            url = item[field]
            fetch(url)
            checked.append(url)
        data = fetch(item["license_url"])
        if digest_bytes(data) != item["license_sha256"]:
            refused(f"licence URL bytes differ from pin: {item['license_url']}")
    for url in (offer["offer_document_url"], offer["build"]["recipe_url"],
                offer["build"]["manifest_url"], offer["build"]["offer_json_url"]):
        fetch(url)
        checked.append(url)
    return checked


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="command", required=True)
    check = subs.add_parser("verify")
    check.add_argument("--root", default=str(DESKTOP))
    check.add_argument("--remote", action="store_true")
    args = parser.parse_args(argv)
    try:
        manifest, offer, doc = verify(args.root)
        if args.remote:
            for url in remote_check(offer, doc):
                print(f"R445 source offer remote OK: {url}")
        print("R445 source offer verify OK: 2 pinned sources, URLs, licence texts and notices present")
        return 0
    except (OSError, ValueError, KeyError, TypeError) as exc:
        print(f"R445 source offer refused: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
