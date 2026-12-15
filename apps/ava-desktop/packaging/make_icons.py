#!/usr/bin/env python3
"""Generate the Ava desktop icons with the Python standard library only.

Draws the same mint bottle on the dark ink ground as the Rust window/tray icon,
writes PNG sizes 16..1024, a multi-size Windows .ico (32-bit BMP DIB entries so
NSIS and Explorer both parse it) and, when given --icns, an Apple .icns made of
PNG entries (plus an iconset for `iconutil` if a runner has it).
"""

import argparse
import os
import struct
import sys
import zlib

N850 = (23, 22, 19)
SIGNAL = (124, 240, 192)
INK = (247, 245, 239)


def pixel(x: int, y: int, size: int):
    u = x / size
    v = y / size
    # rounded square background
    radius = 0.16
    cx = min(max(u, radius), 1 - radius)
    cy = min(max(v, radius), 1 - radius)
    if (u - cx) ** 2 + (v - cy) ** 2 > radius ** 2:
        return (0, 0, 0, 0)
    rgb = N850
    # bottle body
    if 0.34 <= u < 0.67 and 0.31 <= v < 0.86:
        corner_x = u < 0.375 or u >= 0.64
        corner_y = v < 0.345 or v >= 0.825
        if not (corner_x and corner_y):
            rgb = SIGNAL
    # neck
    if 0.43 <= u < 0.58 and 0.19 <= v < 0.33:
        rgb = SIGNAL
    # cap
    if 0.40 <= u < 0.61 and 0.12 <= v < 0.20:
        rgb = INK
    # shine
    if 0.405 <= u < 0.435 and 0.41 <= v < 0.74:
        rgb = (255, 255, 255)
    return (rgb[0], rgb[1], rgb[2], 255)


def render(size: int):
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            row.extend(pixel(x, y, size))
        rows.append(bytes(row))
    return rows


def png_bytes(size: int) -> bytes:
    rows = render(size)
    raw = b"".join(b"\x00" + row for row in rows)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def ico_dib(size: int) -> bytes:
    """One ICO entry's image: BITMAPINFOHEADER + BGRA pixels bottom-up + AND mask."""
    rows = render(size)
    header = struct.pack("<IiiHHIIiiII", 40, size, size * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    pixels = bytearray()
    for y in range(size - 1, -1, -1):
        row = rows[y]
        for x in range(size):
            r, g, b, a = row[x * 4 : x * 4 + 4]
            pixels.extend((b, g, r, a))
    mask_row_bytes = ((size + 31) // 32) * 4
    mask = bytes(mask_row_bytes * size)
    return header + bytes(pixels) + mask


def ico_bytes(sizes) -> bytes:
    images = [ico_dib(s) for s in sizes]
    header = struct.pack("<HHH", 0, 1, len(sizes))
    offset = 6 + 16 * len(sizes)
    entries = bytearray()
    data = bytearray()
    for size, image in zip(sizes, images):
        entries.extend(struct.pack("<BBBBHHII", 0 if size == 256 else size, 0 if size == 256 else size, 0, 0, 1, 32, len(image), offset))
        data.extend(image)
        offset += len(image)
    return bytes(header) + bytes(entries) + bytes(data)


def icns_bytes(sizes) -> bytes:
    # icp4=16, icp5=32, icp6=64, ic07=128, ic08=256, ic09=512, ic10=1024
    types = {16: b"icp4", 32: b"icp5", 64: b"icp6", 128: b"ic07", 256: b"ic08", 512: b"ic09", 1024: b"ic10"}
    chunks = bytearray()
    for size in sizes:
        if size not in types:
            continue
        png = png_bytes(size)
        chunks.extend(types[size] + struct.pack(">I", len(png) + 8) + png)
    return b"icns" + struct.pack(">I", len(chunks) + 8) + bytes(chunks)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    out = args.out
    os.makedirs(out, exist_ok=True)
    sizes = [16, 32, 64, 128, 256, 512, 1024]
    for size in sizes:
        with open(os.path.join(out, f"icon-{size}.png"), "wb") as fh:
            fh.write(png_bytes(size))
    with open(os.path.join(out, "icon.ico"), "wb") as fh:
        fh.write(ico_bytes([16, 32, 48, 64, 128, 256]))
    # 48 px is not in the PNG list; write one for completeness.
    with open(os.path.join(out, "icon-48.png"), "wb") as fh:
        fh.write(png_bytes(48))
    with open(os.path.join(out, "icon.icns"), "wb") as fh:
        fh.write(icns_bytes(sizes))
    print(f"icons written to {out}: {len(sizes) + 3} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
