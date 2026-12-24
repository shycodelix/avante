#!/usr/bin/env python3
"""R-438: receipt rejects changed files, forged source status and bad manifest."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("provenance", Path(__file__).with_name("ffmpeg_linux_provenance.py"))
provenance = importlib.util.module_from_spec(spec)
spec.loader.exec_module(provenance)


class ProvenanceTests(unittest.TestCase):
    def test_exact_bytes_and_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "asset"
            path.write_bytes(b"pinned fixture")
            digest = provenance.sha256(path)
            self.assertEqual(provenance.checked(path, digest)["bytes"], 14)
            changed = "0" * 64
            with self.assertRaises(ValueError):
                provenance.checked(path, changed)
            link = Path(folder) / "link"
            link.symlink_to(path)
            with self.assertRaises(ValueError):
                provenance.checked(link, digest)
            path.write_bytes(b"modified")
            with self.assertRaises(ValueError):
                provenance.checked(path, digest)

    def test_manifest_needs_one_exact_required_entry(self):
        digest = "a" * 64
        entry = {"path": "bin/ffmpeg", "sha256": digest, "bytes": 7, "required": True}
        provenance.require_manifest({"files": [entry]}, "bin/ffmpeg", digest, 7)
        for entries in ([], [entry, entry], [{**entry, "required": False}], [{**entry, "bytes": 8}], [{**entry, "sha256": "b" * 64}]):
            with self.subTest(entries=entries):
                with self.assertRaises(ValueError):
                    provenance.require_manifest({"files": entries}, "bin/ffmpeg", digest, 7)

    def test_unresolved_and_forged_mapping_never_pass_release_gate(self):
        valid = {
            "schema": 1, "target": "linux-x86_64",
            "public_release_ready": False,
            "corresponding_source": provenance.source_hold(),
        }
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / provenance.RECEIPT
            path.write_text(json.dumps(valid))
            self.assertEqual(provenance.require_source_ready(path), 3)
            self.assertIsNone(valid["corresponding_source"]["source_access_directions"])
            for forged in ({**valid, "public_release_ready": True},
                           {**valid, "target": "other"},
                           {**valid, "corresponding_source": {}},
                           {**valid, "corresponding_source": {**provenance.source_hold(), "status": "verified"}},
                           {**valid, "corresponding_source": {**provenance.source_hold(), "matching_source_verified": True}},
                           {**valid, "corresponding_source": {**provenance.source_hold(), "source_access_directions": "https://example.org/source"}}):
                path.write_text(json.dumps(forged))
                with self.assertRaises(ValueError):
                    provenance.require_source_ready(path)
            for malformed in ("not json", "[]", "null", json.dumps({**valid, "corresponding_source": []})):
                path.write_text(malformed)
                self.assertEqual(provenance.main(["--require-source-ready", str(path)]), 2)
            path.unlink()
            self.assertEqual(provenance.main(["--require-source-ready", str(path)]), 2)

    def test_producer_reported_readme_is_not_a_source_verdict(self):
        fields = provenance.producer_reported_build("build: example\nversion: 1.2\nlibx264: 3\nlibvo-amrwbenc: 4\nemail: example@example.org\n")
        self.assertEqual(fields, {"build": "example", "version": "1.2", "libx264": "3", "libvo-amrwbenc": "4"})
        self.assertEqual(provenance.source_hold()["status"], "unresolved")
        with self.assertRaises(ValueError):
            provenance.producer_reported_build("version: 1\nversion: 2")

    def test_stage_and_receipt_pin_the_same_release_assets(self):
        stage = Path(__file__).with_name("stage.sh").read_text()
        for asset, digest in provenance.ASSETS.items():
            self.assertIn(digest, stage)
            # The raw executable is the decompressed gzip, not fetched separately.
            if asset != "ffmpeg-linux-x64":
                self.assertIn(provenance.RELEASE + "/" + asset, stage)


if __name__ == "__main__":
    unittest.main()
