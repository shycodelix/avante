"""Offline verifier/creator for the R445 v1 *private candidate* source kit."""
import argparse
import hashlib
import os
from pathlib import Path
import stat
import sys

RECIPE = "build-recipe.sh.txt"  # inert copy; never execute kit contents
RECIPE_PATH = Path(__file__).with_name("build-ffmpeg-candidate.sh")
TOOLCHAIN = "historical-toolchain.txt"
SUMS = "R445-v1.sha256"
# Build evidence from installed candidate job 159374671019, not a runner lock.
TOOLCHAIN_TEXT = b"""FFmpeg n7.1.6 commit=bfc1195a2bc9b3d88cd4d1fddfb23193a6ef08ee tree=1b7a172a670a09e280ab1e5f34b2c79ad02386c9
x264 commit=31e19f92f00c7003fa115047ce50978bc98c3a0d tree=898c5c5b3851a8736e44fcb69ccd2b29fd84a48f
gcc (Ubuntu 13.3.0-6ubuntu2~24.04.1) 13.3.0
GNU ld (GNU Binutils for Ubuntu) 2.42
GNU Make 4.3
1.8.1
binutils	2.42-4ubuntu2.11
gcc	4:13.2.0-7ubuntu1
gcc-13	13.3.0-6ubuntu2~24.04.1
libc6:amd64	2.39-0ubuntu8.12
libc6-dev:amd64	2.39-0ubuntu8.12
make	4.3-4.1build2
pkg-config:amd64	1.8.1-2build1
"""
INPUTS = {
    "ffmpeg.tar.gz": "b0e353fb37e6db6a0eca2a57444015af10185077fed09129316e2ba81026da61",
    "x264.tar.gz": "531d3ce76e81f14fd0fe6077cb6e8459debd6f4c9afdaac0d025d4a47dcd7c94",
    "ffmpeg.COPYING.GPLv2": "8177f97513213526df2cf6184d8ff986c675afb514d4e68a404010521b880643",
    "x264.COPYING": "32b1062f7da84967e7019d01ab805935caa7ab7321a7ced0e30ebe75e5df1670",
}
PINS = {**INPUTS, RECIPE: "48dee1fa6d853f2e0176f8a74c378594a46b08c69f4457663ce805b54f669905",
        TOOLCHAIN: "c0f6e3bc65d76f074e17805b0a975e26ed781400c0f1936127e8359a6c3ee4c1"}
CAP = 32 * 1024 * 1024  # Neither pinned archive is over 16 MiB.


def clean(path):
    path = Path(path).absolute()
    if ".." in path.parts or path != path.resolve(strict=True):
        raise ValueError("expected an existing path without symlinks or traversal")
    return path


def regular(path):
    path = clean(path)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as f:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > CAP:
            raise ValueError("expected a bounded regular file")
        data = f.read(CAP + 1)
        if len(data) > CAP:
            raise ValueError("input exceeds size limit")
        return data


def checked(name, data):
    if hashlib.sha256(data).hexdigest() != PINS[name]:
        raise ValueError(f"digest mismatch: {name}")
    return data


def manifest():
    return "".join(f"{PINS[n]}  {n}\n" for n in sorted(PINS)).encode("ascii")


def private_dir(path):
    info = clean(path).stat()
    if (not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid()
            or stat.S_IMODE(info.st_mode) != 0o700):
        raise ValueError("use a private, owner-only directory (0700)")


def outside_artifacts(dest):
    if (dest.name in {"", ".", ".."} or {"smoke-out", "artifact", "artifacts", ".git"} & set(dest.parts)
            or any(os.path.lexists(p / ".git") for p in [dest, *dest.parents])
            or dest.is_relative_to(Path(__file__).resolve().parents[3])):
        raise ValueError("destination must be outside a repository or artifact directory")


def create(inputs, destination):
    if os.getenv("CI") or os.getenv("GITHUB_ACTIONS"):
        raise ValueError("kit creation is local only; never place it in CI artifacts")
    dest = Path(destination).absolute()
    parent = clean(dest.parent)
    private_dir(parent)
    outside_artifacts(dest)
    inputs = clean(inputs)
    payload = {name: checked(name, regular(inputs / name)) for name in INPUTS}
    payload[RECIPE] = checked(RECIPE, regular(RECIPE_PATH))
    payload[TOOLCHAIN] = checked(TOOLCHAIN, TOOLCHAIN_TEXT)
    payload[SUMS] = manifest()
    dest.mkdir(mode=0o700)  # never reuse an existing path
    created = []
    try:
        for name, data in payload.items():
            path = dest / name
            fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            created.append(path)
            with os.fdopen(fd, "wb") as f:
                f.write(data)
        verify(dest)
    except BaseException:
        for path in created:
            path.unlink()
        dest.rmdir()
        raise


def verify(directory):
    directory = clean(directory)
    private_dir(directory)
    if {p.name for p in directory.iterdir()} != set(PINS) | {SUMS}:
        raise ValueError("source kit has missing or extra entries")
    for name in PINS:
        checked(name, regular(directory / name))
    if regular(directory / SUMS) != manifest():
        raise ValueError("manifest differs from trusted v1 pins")


def prebuild(inputs, work):
    if not Path(inputs).is_absolute() or not Path(work).is_absolute():
        raise ValueError("prebuild requires absolute paths")
    inputs, work = clean(inputs), clean(work)
    private_dir(work)
    outside_artifacts(work)
    if work.is_relative_to(inputs):
        raise ValueError("build outside the source inputs")
    for name in ("build", "prefix", "x264-build.log", "ffmpeg-build.log"):
        if os.path.lexists(work / name):
            raise ValueError(f"output already exists: {name}")
    mode = os.environ.get("R445_BUILD_INPUTS", "private-kit")
    if mode == "private-kit":
        verify(inputs)  # the receipt, notices and recipe matter even with intact archives
        return
    if mode != "ci-archives" or os.environ.get("GITHUB_ACTIONS") != "true":
        raise ValueError("expected private-kit or explicit CI archive proof")
    if any(os.path.lexists(inputs / name) for name in (RECIPE, TOOLCHAIN, SUMS)):
        raise ValueError("private kit members are not raw CI proof inputs")
    for name in ("ffmpeg.tar.gz", "x264.tar.gz"):
        checked(name, regular(inputs / name))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="command", required=True)
    create_cmd = subs.add_parser("create")
    create_cmd.add_argument("inputs", type=Path)
    create_cmd.add_argument("destination", type=Path)
    subs.add_parser("verify").add_argument("directory", type=Path)
    build = subs.add_parser("prebuild")
    build.add_argument("directory", type=Path)
    build.add_argument("work", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "create":
            create(args.inputs, args.destination)
        elif args.command == "verify":
            verify(args.directory)
        else:  # private proof pre-build gate, never unpack or run source here
            prebuild(args.directory, args.work)
    except (OSError, ValueError) as e:
        parser.exit(1, f"R445 refused: {e}\n")
    print(f"R445 {args.command} OK (local inputs only; not a release receipt)")


if __name__ == "__main__":
    main()
