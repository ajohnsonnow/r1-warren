#!/usr/bin/env python3
"""Dense grid montage of finished assets for fast human/Claude review.
Lays every icon (or card) into paginated sheets with a filename label under each,
so the whole set can be eyeballed in a handful of images.

  python _montage.py --asset icon --cols 11 --cell 100 --rows 9
"""
import argparse, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
BG = (17, 17, 17)
FG = (200, 200, 200)

for _s in (sys.stdout, sys.stderr):
    try: _s.reconfigure(encoding="utf-8")
    except Exception: pass

def font(size):
    for n in ("arial.ttf", "DejaVuSans.ttf"):
        try: return ImageFont.truetype(n, size)
        except OSError: continue
    return ImageFont.load_default()

def main(a):
    src = HERE / "assets" / ("icons" if a.asset == "icon" else "cards")
    ext = "png" if a.asset == "icon" else "jpg"
    files = sorted(src.glob(f"*.{ext}"))
    if a.apps:
        want = set(a.apps.split(","))
        files = [f for f in files if f.stem in want]
    if not files:
        print(f"no {a.asset}s in {src}", file=sys.stderr); return 1
    cw = a.cell
    ch = a.cell + (16 if a.asset == "icon" else 16)  # label strip
    if a.asset == "card":
        cw = int(a.cell * 240 / 282)  # keep card aspect within the cell height
    per = a.cols * a.rows
    sheets = (len(files) + per - 1) // per
    f = font(10)
    out = []
    for s in range(sheets):
        chunk = files[s * per:(s + 1) * per]
        rows = (len(chunk) + a.cols - 1) // a.cols
        W = a.cols * (cw + 6) + 6
        H = rows * (ch + 4) + 6
        sheet = Image.new("RGB", (W, H), BG)
        d = ImageDraw.Draw(sheet)
        for i, p in enumerate(chunk):
            r, c = divmod(i, a.cols)
            x = 6 + c * (cw + 6); y = 6 + r * (ch + 4)
            try:
                im = Image.open(p).convert("RGB").resize((cw, a.cell), Image.LANCZOS)
                sheet.paste(im, (x, y))
            except Exception:
                d.rectangle([x, y, x + cw, y + a.cell], outline=(200, 60, 60))
            d.text((x, y + a.cell + 2), p.stem[:16], font=f, fill=FG)
        op = HERE / "audit" / f"montage-{a.asset}-{s+1:02d}.png"
        op.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(op)
        out.append(op)
        print(f"wrote {op.name}  {sheet.width}x{sheet.height}  ({len(chunk)} {a.asset}s)")
    print(f"{len(files)} {a.asset}s -> {sheets} sheet(s)")
    return 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--asset", choices=["icon", "card"], default="icon")
    ap.add_argument("--cols", type=int, default=11)
    ap.add_argument("--cell", type=int, default=100)
    ap.add_argument("--rows", type=int, default=9)
    ap.add_argument("--apps", default=None, help="comma-separated app names to include")
    raise SystemExit(main(ap.parse_args()))
