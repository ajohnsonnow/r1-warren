#!/usr/bin/env python3
"""Deterministic background-flatten for icons whose generated background came out
gray/colored instead of near-black. Flood-fills from the border inward, replacing the
background-connected region with #111111. Safe because icons have generous padding
(subject is centered, not touching edges), so the flood stops at the subject's color edge.

  python _darken_bg.py --apps a,b,c                 # -> audit/bgfix/<name>.png (preview)
  python _darken_bg.py --apps a,b,c --inplace       # overwrite assets/icons/<name>.png
"""
import argparse, sys
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ICONS = HERE / "assets" / "icons"
FILL = (17, 17, 17)

def luminance(px):
    return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]

def darken(path: Path, out: Path, thresh: int):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    # Only act if the background is actually light-ish (avg corner luminance high); else copy as-is.
    corners = [im.getpixel(p) for p in ((1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2))]
    if sum(luminance(c) for c in corners) / 4 < 50:
        im.save(out); return False
    # Flood-fill from a dense ring of border seeds; thresh compares to each seed's local color,
    # so a uniform gray/colored bg fills to black while the subject's color edge halts it.
    seeds = []
    for x in range(0, w, 3):
        seeds += [(x, 0), (x, h - 1)]
    for y in range(0, h, 3):
        seeds += [(0, y), (w - 1, y)]
    for s in seeds:
        ImageDraw.floodfill(im, s, FILL, thresh=thresh)
    im.save(out)
    return True

def main(a):
    names = [n for n in a.apps.split(",") if n] if a.apps else [p.stem for p in ICONS.glob("*.png")]
    outdir = ICONS if a.inplace else (HERE / "audit" / "bgfix")
    if not a.inplace:
        outdir.mkdir(parents=True, exist_ok=True)
    changed = 0
    for n in names:
        src = ICONS / f"{n}.png"
        if not src.exists():
            print(f"  ! {n}: missing"); continue
        if darken(src, outdir / f"{n}.png", a.thresh):
            changed += 1
    where = "in place" if a.inplace else str(outdir)
    print(f"darkened {changed}/{len(names)} -> {where}")
    return 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--apps", default=None, help="comma-separated names (default: all icons)")
    ap.add_argument("--thresh", type=int, default=55, help="flood-fill color tolerance")
    ap.add_argument("--inplace", action="store_true", help="overwrite assets/icons (else audit/bgfix)")
    raise SystemExit(main(ap.parse_args()))
