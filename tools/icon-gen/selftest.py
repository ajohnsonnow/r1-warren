#!/usr/bin/env python3
"""
selftest.py — verify the offline half of the pipeline without a GPU.

Synthesizes ComfyUI-style raw PNGs, runs them through postprocess, and asserts
the screen-correct dimensions + <=50KB ceiling. Then drops a few fake pilot
assets so contact_sheet.py can be exercised end-to-end. Run anytime to confirm
Pillow + presets are sane before committing GPU time.

    python selftest.py
"""

import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

import postprocess

HERE = Path(__file__).resolve().parent
PRESETS = json.loads((HERE / "style-presets.json").read_text("utf-8"))

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def fake_raw(w: int, h: int, seed: int) -> bytes:
    """A dark, bold, high-contrast stand-in for a real ComfyUI output."""
    img = Image.new("RGB", (w, h), (17, 17, 17))
    d = ImageDraw.Draw(img)
    palette = [(99, 153, 34), (55, 138, 221), (239, 159, 39), (226, 75, 74), (29, 158, 117)]
    c = palette[seed % len(palette)]
    cx, cy = w // 2, h // 2
    r = min(w, h) // 3
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
    d.rectangle([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=(17, 17, 17))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def check(asset: str, seed: int) -> bytes:
    preset = PRESETS["assets"][asset]
    raw = fake_raw(preset["gen_w"], preset["gen_h"], seed)
    out = postprocess.process_asset(asset, raw, preset)
    im = Image.open(io.BytesIO(out))
    assert im.size == (preset["out_w"], preset["out_h"]), f"{asset} dims {im.size}"
    assert len(out) <= preset["max_bytes"], f"{asset} {len(out)}B > ceiling"
    fmt = "PNG" if preset["format"] == "png" else "JPEG"
    assert im.format == fmt, f"{asset} format {im.format} != {fmt}"
    print(f"  OK {asset:<5} {im.size[0]}x{im.size[1]} {im.format:<4} {len(out)//1024}KB "
          f"(ceiling {preset['max_bytes']//1024}KB)")
    return out


def main() -> int:
    print("postprocess checks:")
    check("icon", 0)
    check("card", 1)

    print("\nseeding fake pilot assets for contact_sheet:")
    apps = PRESETS["pilot_apps"][:4]
    for i, model in enumerate(("flux-dev", "sdxl-icon")):
        d = HERE / "pilot" / model
        d.mkdir(parents=True, exist_ok=True)
        for j, app in enumerate(apps):
            (d / f"{app}.icon.png").write_bytes(
                postprocess.process_asset("icon", fake_raw(1024, 1024, i * 7 + j), PRESETS["assets"]["icon"]))
            (d / f"{app}.card.jpg").write_bytes(
                postprocess.process_asset("card", fake_raw(896, 1024, i * 5 + j), PRESETS["assets"]["card"]))
        print(f"  wrote {len(apps)*2} assets to pilot/{model}/")

    print("\nAll offline checks passed. Now run:  python contact_sheet.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
