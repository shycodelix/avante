"""R-445 ELF glibc symbol floor helpers (no network, no execution)."""
import re


def glibc_versions(text):
    versions = set(re.findall(r"GLIBC_(\d+(?:\.\d+)+)", text))
    return sorted(versions, key=lambda v: tuple(int(x) for x in v.split(".")))


def required_glibc(text):
    versions = glibc_versions(text)
    if not versions:
        raise ValueError("R-445: no GLIBC symbol versions in ELF dynamic table")
    return versions[-1]


def verify_glibc(text, expected):
    actual = required_glibc(text)
    if not expected or actual != expected:
        raise ValueError(f"R-445: glibc symbol floor {actual} differs from pinned {expected}")
    return actual
