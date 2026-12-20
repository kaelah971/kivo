#!/usr/bin/env python3
"""Pack captured Judge Tour screenshots into compressed WebP files.

Usage: python scripts/lib/webp_pack.py <png-dir> <out-dir> [--quality 72]

Every PNG in <png-dir> becomes <out-dir>/<name>.webp at the same pixel size.
Fails if any single WebP exceeds --max-kb (default 140 KB) so the tour assets
stay light.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from PIL import Image


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("src", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--quality", type=int, default=72)
    parser.add_argument("--max-kb", type=float, default=140.0)
    args = parser.parse_args()

    pngs = sorted(args.src.glob("*.png"))
    if not pngs:
        print(f"No PNG files in {args.src}", file=sys.stderr)
        return 1

    args.out.mkdir(parents=True, exist_ok=True)
    total = 0
    too_big = []
    for png in pngs:
        with Image.open(png) as raw:
            img = raw.convert("RGB")
            out = args.out / f"{png.stem}.webp"
            img.save(out, "WEBP", quality=args.quality, method=6)
            size = out.stat().st_size
            total += size
            kb = size / 1024.0
            print(f"{out.name}: {img.width}x{img.height} {kb:.1f} KB")
            if kb > args.max_kb:
                too_big.append(f"{out.name} ({kb:.1f} KB)")
    print(f"{len(pngs)} files, {total / 1024.0:.1f} KB total")
    if too_big:
        print("Over size limit: " + ", ".join(too_big), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
