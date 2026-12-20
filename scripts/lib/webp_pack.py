#!/usr/bin/env python3
"""Pack captured README screenshots into compressed WebP files.

Usage: python scripts/lib/webp_pack.py <png-dir> <out-dir> [--quality 68] [--max-kb 140] [--max-total-kb 1400]

Every PNG in <png-dir> becomes <out-dir>/<name>.webp at the same pixel size.
Fails if any single WebP exceeds --max-kb or the folder exceeds --max-total-kb
so the README gallery stays light.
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
    parser.add_argument("--max-width", type=int, default=0, help="downscale wider images (0 = keep size)")
    parser.add_argument("--quality", type=int, default=68)
    parser.add_argument("--max-kb", type=float, default=140.0)
    parser.add_argument("--max-total-kb", type=float, default=1400.0)
    args = parser.parse_args()

    pngs = sorted(args.src.glob("*.png"))
    if not pngs:
        print(f"No PNG files in {args.src}", file=sys.stderr)
        return 1

    args.out.mkdir(parents=True, exist_ok=True)
    total = 0
    too_big: list[str] = []
    for png in pngs:
        with Image.open(png) as raw:
            img = raw.convert("RGB")
            if args.max_width and img.width > args.max_width:
                height = round(img.height * args.max_width / img.width)
                img = img.resize((args.max_width, height), Image.Resampling.LANCZOS)
            out = args.out / f"{png.stem}.webp"
            img.save(out, "WEBP", quality=args.quality, method=6)
            size = out.stat().st_size
            total += size
            kb = size / 1024.0
            print(f"{out.name}: {img.width}x{img.height} {kb:.1f} KB")
            if kb > args.max_kb:
                too_big.append(f"{out.name} ({kb:.1f} KB)")
    total_kb = total / 1024.0
    print(f"{len(pngs)} files, {total_kb:.1f} KB total")
    if too_big:
        print("Over per-file limit: " + ", ".join(too_big), file=sys.stderr)
        return 1
    if total_kb > args.max_total_kb:
        print(f"Over folder limit: {total_kb:.1f} KB > {args.max_total_kb:.0f} KB", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
