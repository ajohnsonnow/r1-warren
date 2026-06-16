#!/usr/bin/env python3
"""
contact_sheet.py — assemble the pilot bake-off montage for human review.

Reads pilot/<model>/<app>.<asset>.<ext> (written by `generate.py --pilot`) and
builds review sheets:

  contact-sheet-icons.png    each icon at full / 64 / 48 px, models side-by-side
  contact-sheet-cards.png    each card at native 240x282, models side-by-side
  contact-sheet-screens.png  icons composited onto a mock 240x282 R1 home screen

The 64/48px columns are the real test: an icon that dies at 48px fails the brief.

    python contact_sheet.py            # build all sheets from ./pilot
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
PILOT = HERE / "pilot"
BG = (17, 17, 17)
SCREEN_BG = (13, 6, 8)
FG = (220, 220, 220)
ACCENT = (99, 153, 34)

APPS = {a["name"]: a for a in json.loads((HERE / "apps.json").read_text("utf-8"))}

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def font(size: int):
    for name in ("arialbd.ttf", "arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def models() -> list[str]:
    return sorted(d.name for d in PILOT.iterdir() if d.is_dir()) if PILOT.exists() else []


def collect(asset: str) -> dict:
    """{model: {app: path}} for a given asset type."""
    out = {}
    for m in models():
        d = PILOT / m
        found = {}
        for p in d.glob(f"*.{asset}.*"):
            app = p.name.split(f".{asset}.")[0]
            found[app] = p
        if found:
            out[m] = found
    return out


def label(draw, xy, text, size=12, fill=FG):
    draw.text(xy, text, font=font(size), fill=fill)


def icon_sheet(data: dict) -> Image.Image | None:
    if not data:
        return None
    apps = sorted({a for m in data.values() for a in m})
    mlist = list(data)
    sizes = [128, 64, 48]
    block_w = sum(sizes) + 2 * len(sizes) + 10
    label_w = 130
    row_h = 128 + 26
    head_h = 30
    W = label_w + block_w * len(mlist)
    H = head_h + row_h * len(apps)
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)

    for j, m in enumerate(mlist):
        label(d, (label_w + j * block_w + 4, 8), m, 14, ACCENT)
    for i, app in enumerate(apps):
        y = head_h + i * row_h
        label(d, (6, y + 50), app, 12)
        cat = APPS.get(app, {}).get("style_key", "")
        label(d, (6, y + 66), cat[:18], 9, (120, 120, 120))
        for j, m in enumerate(mlist):
            p = data[m].get(app)
            x = label_w + j * block_w
            if not p:
                continue
            kb = p.stat().st_size // 1024
            img = Image.open(p).convert("RGB")
            cx = x
            for s in sizes:
                sheet.paste(img.resize((s, s), Image.LANCZOS), (cx, y))
                cx += s + 2
            label(d, (x, y + 130), f"{kb}KB", 9, (150, 150, 150))
    return sheet


def card_sheet(data: dict) -> Image.Image | None:
    if not data:
        return None
    apps = sorted({a for m in data.values() for a in m})
    mlist = list(data)
    cw, ch = 240, 282
    label_w = 130
    gap = 12
    W = label_w + (cw + gap) * len(mlist)
    H = 30 + (ch + 24) * len(apps)
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    for j, m in enumerate(mlist):
        label(d, (label_w + j * (cw + gap), 8), m, 14, ACCENT)
    for i, app in enumerate(apps):
        y = 30 + i * (ch + 24)
        label(d, (6, y + ch // 2), app, 12)
        for j, m in enumerate(mlist):
            p = data[m].get(app)
            if not p:
                continue
            sheet.paste(Image.open(p).convert("RGB").resize((cw, ch)), (label_w + j * (cw + gap), y))
    return sheet


def mock_screen(app: str, icon_path: Path) -> Image.Image:
    """A 240x282 R1 home-screen preview with the generated icon in place."""
    s = Image.new("RGB", (240, 282), SCREEN_BG)
    d = ImageDraw.Draw(s)
    d.rectangle([0, 0, 239, 281], outline=ACCENT, width=5)
    icon = Image.open(icon_path).convert("RGB").resize((50, 50), Image.LANCZOS)
    s.paste(icon, (95, 70))
    title = APPS.get(app, {}).get("title", app).upper()
    d.text((120, 140), title, font=font(14), fill=(200, 112, 90), anchor="mm")
    sub = (APPS.get(app, {}).get("description", "") or "")[:40]
    d.text((120, 162), sub, font=font(9), fill=(90, 90, 90), anchor="mm")
    d.text((120, 268), "PTT = action", font=font(9), fill=(60, 60, 60), anchor="mm")
    return s


def screens_sheet(data: dict) -> Image.Image | None:
    if not data:
        return None
    mlist = list(data)
    apps = sorted({a for m in data.values() for a in m})
    gap = 12
    W = 130 + (240 + gap) * len(mlist)
    H = 30 + (282 + 20) * len(apps)
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    for j, m in enumerate(mlist):
        label(d, (130 + j * (240 + gap), 8), m, 14, ACCENT)
    for i, app in enumerate(apps):
        y = 30 + i * (282 + 20)
        label(d, (6, y + 130), app, 12)
        for j, m in enumerate(mlist):
            p = data[m].get(app)
            if p:
                sheet.paste(mock_screen(app, p), (130 + j * (240 + gap), y))
    return sheet


def main() -> int:
    if not PILOT.exists():
        print("No pilot/ directory — run `generate.py --pilot ...` first.", file=sys.stderr)
        return 1
    icons = collect("icon")
    cards = collect("card")
    outputs = []
    for name, sheet in (
        ("contact-sheet-icons.png", icon_sheet(icons)),
        ("contact-sheet-cards.png", card_sheet(cards)),
        ("contact-sheet-screens.png", screens_sheet(icons)),
    ):
        if sheet is not None:
            out = PILOT / name
            sheet.save(out)
            outputs.append(out)
            print(f"wrote {out.relative_to(HERE.parent.parent)}  ({sheet.width}x{sheet.height})")
    if not outputs:
        print("No pilot assets found to montage.", file=sys.stderr)
        return 1
    print("\nReview checklist: legible at 48px? high contrast on dark? bold/simple? "
          "cohesive set? on-palette? <=50KB?")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
