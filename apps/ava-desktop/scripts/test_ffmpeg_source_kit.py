"""Offline R445 private source kit; all fixture bytes are synthetic."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import ffmpeg_source_kit as kit


class TrustedInputsTests(unittest.TestCase):
    def test_checked_in_recipe_and_historical_toolchain_match_pins(self):
        kit.checked(kit.RECIPE, kit.regular(kit.RECIPE_PATH))
        kit.checked(kit.TOOLCHAIN, kit.TOOLCHAIN_TEXT)


class KitTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.inputs = self.root / "inputs"
        self.inputs.mkdir()
        self.dest = self.root / "kit"
        self.payload = {k: f'fixture: {k}\n'.encode() for k in kit.PINS}
        for name in kit.INPUTS:
            (self.inputs / name).write_bytes(self.payload[name])
        self.recipe = self.root / "recipe"
        self.recipe.write_bytes(self.payload[kit.RECIPE])
        self.enterContext(patch.dict(kit.PINS, {k: hashlib.sha256(v).hexdigest()
                                                for k, v in self.payload.items()}))
        self.enterContext(patch.object(kit, "RECIPE_PATH", self.recipe))
        self.enterContext(patch.object(kit, "TOOLCHAIN_TEXT", self.payload[kit.TOOLCHAIN]))
        self.enterContext(patch.dict(os.environ, {"CI": "", "GITHUB_ACTIONS": ""}))

    def test_relocated_intact_private_files(self):
        kit.create(self.inputs, self.dest)
        self.assertEqual(self.dest.stat().st_mode & 0o777, 0o700)
        self.assertEqual({f.stat().st_mode & 0o777 for f in self.dest.iterdir()}, {0o600})
        self.dest.rename(self.root / "moved")
        kit.verify(self.root / "moved")

    def test_missing_either_archive(self):
        kit.create(self.inputs, self.dest)
        for name in ("ffmpeg.tar.gz", "x264.tar.gz"):
            with self.subTest(name=name):
                (self.dest / name).unlink()
                with self.assertRaises(ValueError):
                    kit.verify(self.dest)
                (self.dest / name).write_bytes(self.payload[name])

    def test_modified_source_recipe_notice_or_toolchain_even_with_rewritten_manifest(self):
        kit.create(self.inputs, self.dest)
        for name in self.payload:
            with self.subTest(name=name):
                path = self.dest / name
                original = path.read_bytes()
                mutated = self.payload["x264.tar.gz"] if name == "ffmpeg.tar.gz" else b"changed"
                path.write_bytes(mutated)
                receipt = self.dest / kit.SUMS
                before = receipt.read_bytes()
                receipt.write_bytes(before.replace(hashlib.sha256(original).hexdigest().encode(),
                                                   hashlib.sha256(mutated).hexdigest().encode()))
                with self.assertRaises(ValueError):
                    kit.verify(self.dest)
                receipt.write_bytes(before)
                path.write_bytes(original)

    def test_extra_file_manifest_and_symlink_refused(self):
        kit.create(self.inputs, self.dest)
        extra = self.dest / "extra"
        extra.touch()
        with self.assertRaises(ValueError):
            kit.verify(self.dest)
        extra.unlink()
        receipt = self.dest / kit.SUMS
        before = receipt.read_bytes()
        receipt.write_bytes(b"other")
        with self.assertRaises(ValueError):
            kit.verify(self.dest)
        receipt.write_bytes(before)
        name = "ffmpeg.tar.gz"
        (self.dest / name).unlink()
        (self.dest / name).symlink_to(self.inputs / name)
        with self.assertRaises((OSError, ValueError)):
            kit.verify(self.dest)

    def test_bad_source_and_overwrite(self):
        source = self.inputs / "x264.tar.gz"
        source.write_bytes(b"wrong")
        with self.assertRaises(ValueError):
            kit.create(self.inputs, self.dest)
        self.assertFalse(self.dest.exists())
        source.write_bytes(self.payload[source.name])
        kit.create(self.inputs, self.dest)
        with self.assertRaises((OSError, ValueError)):
            kit.create(self.inputs, self.dest)
        kit.verify(self.dest)

    def test_output_location_and_ci(self):
        for name in ("smoke-out", "artifact", "git-tree"):
            base = self.root / name
            base.mkdir(mode=0o700)
            if name == "git-tree":
                (base / ".git").touch()
            with self.assertRaises(ValueError):
                kit.create(self.inputs, base / "bundle")
        alias = self.root / "alias"
        alias.symlink_to(self.root, target_is_directory=True)
        for dest in [alias / "bad", self.inputs / ".." / "bad"]:
            with self.assertRaises((OSError, ValueError)):
                kit.create(self.inputs, dest)
        with patch.dict(os.environ, {"CI": "true"}), self.assertRaises(ValueError):
            kit.create(self.inputs, self.dest)

    def test_private_prebuild_rechecks_all_seven_members(self):
        kit.create(self.inputs, self.dest)
        work = self.root / "work"
        work.mkdir(mode=0o700)
        kit.prebuild(self.dest, work)
        for path in sorted(self.dest.iterdir()):
            original = path.read_bytes()
            for action in ("missing", "changed"):
                with self.subTest(member=path.name, action=action):
                    if action == "missing":
                        path.unlink()
                    else:
                        path.write_bytes(b"changed after verification")
                    try:
                        with self.assertRaises((OSError, ValueError)):
                            kit.prebuild(self.dest, work)
                    finally:
                        path.write_bytes(original)
                    self.assertEqual(list(work.iterdir()), [])

    def test_raw_proof_requires_explicit_ci_mode_not_a_missing_kit(self):
        work = self.root / "work"
        work.mkdir(mode=0o700)
        with self.assertRaises((OSError, ValueError)):
            kit.prebuild(self.dest, work)
        for mode, actions in (("private-kit", "true"), ("ci-archives", ""), ("unknown", "true")):
            with self.subTest(mode=mode, actions=actions), patch.dict(os.environ, {
                    "R445_BUILD_INPUTS": mode, "GITHUB_ACTIONS": actions}):
                with self.assertRaises(ValueError):
                    kit.prebuild(self.inputs, work)
        kit.create(self.inputs, self.dest)
        with patch.dict(os.environ, {"R445_BUILD_INPUTS": "ci-archives", "GITHUB_ACTIONS": "true"}):
            kit.prebuild(self.inputs, work)
            with self.assertRaises(ValueError):
                kit.prebuild(self.dest, work)
        self.assertEqual(list(work.iterdir()), [])

    def test_prebuild_rejects_stale_and_unsafe_paths_before_extraction(self):
        # These original path/archive checks exercise the explicit raw CI route.
        self.enterContext(patch.dict(os.environ, {"R445_BUILD_INPUTS": "ci-archives",
                                                 "GITHUB_ACTIONS": "true"}))
        work = self.root / "work"
        work.mkdir(mode=0o700)
        kit.prebuild(self.inputs, work)
        self.assertEqual(list(work.iterdir()), [])
        (work / "prefix").symlink_to(work / "missing")
        with self.assertRaises(ValueError):
            kit.prebuild(self.inputs, work)
        (work / "prefix").unlink()
        (work / "ffmpeg-build.log").touch()
        with self.assertRaises(ValueError):
            kit.prebuild(self.inputs, work)
        (work / "ffmpeg-build.log").unlink()
        child = self.inputs / "work"
        child.mkdir(mode=0o700)
        alias = self.root / "alias"
        alias.symlink_to(work, target_is_directory=True)
        for path in (child, alias, self.root / "work" / "..", Path("relative")):
            with self.assertRaises((ValueError, OSError)):
                kit.prebuild(self.inputs, path)
        (self.inputs / "ffmpeg.tar.gz").write_bytes(b"altered")
        with self.assertRaises(ValueError):
            kit.prebuild(self.inputs, work)

    def test_actual_cli_refuses_synthetic_sources_and_untrusted_pins(self):
        cmd = [sys.executable, "-B", kit.__file__, "create", str(self.inputs), str(self.dest)]
        bad = subprocess.run(cmd, capture_output=True, text=True, check=False)
        self.assertNotEqual(bad.returncode, 0)
        self.assertIn("digest", bad.stderr)
        self.assertFalse(self.dest.exists())
        self.assertNotEqual(subprocess.run(cmd + ["--pins", "fake"], capture_output=True).returncode, 0)


if __name__ == "__main__":
    unittest.main()
