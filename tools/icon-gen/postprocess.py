#!/usr/bin/env python3
"""
postprocess.py — turn a raw ComfyUI PNG into a screen-correct R1 asset.

Reuses the open -> convert -> resize(LANCZOS) -> save(optimize) chain from
backend/routes/image.py (_to_jpeg_b64, lines 97-102), adapted to two
asset types with a hard <=50KB ceiling:

  icon  -> 128x128 PNG, adaptive-palette quantized (flat look + tiny file)
  card  -> 240x282 JPEG, center-cropped to the R1 portrait aspect

Importable (process_asset) or standalone (re-tune existing PNGs without
re-generating):

    python postprocess.py --asset icon  in.png out.png
    python postprocess.py --asset card  --reprocess pilot/flux-dev   # batch a dir
"""

import argparse
import io
from pathlib import Path

from PIL import Image, ImageOps


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def _flatten_on_bg(img: Image.Image, bg_hex: str) -> Image.Image:
    """Composite any alpha onto the app background so 'transparent' reads dark."""
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        base = Image.new("RGB", img.size, hex_to_rgb(bg_hex))
        base.paste(img.convert("RGBA"), mask=img.convert("RGBA").split()[-1])
        return base
    return img.convert("RGB")


def _crop_to_aspect(img: Image.Image, out_w: int, out_h: int) -> Image.Image:
    target = out_w / out_h
    w, h = img.size
    if w / h > target:                      # too wide -> trim sides
        new_w = int(h * target)
        x = (w - new_w) // 2
        return img.crop((x, 0, x + new_w, h))
    new_h = int(w / target)                  # too tall -> trim top/bottom
    y = (h - new_h) // 2
    return img.crop((0, y, w, y + new_h))


def process_icon(png_bytes: bytes, preset: dict) -> bytes:
    img = _flatten_on_bg(Image.open(io.BytesIO(png_bytes)), preset.get("bg", "#111111"))
    img = ImageOps.autocontrast(img, cutoff=1)
    img = img.resize((preset["out_w"], preset["out_h"]), Image.LANCZOS)

    max_bytes = preset["max_bytes"]
    # Step the adaptive palette down until the PNG fits under the ceiling.
    for colors in range(preset["max_colors"], preset["min_colors"] - 1, -8):
        q = img.convert("RGB").quantize(colors=colors, method=Image.MEDIANCUT)
        buf = io.BytesIO()
        q.save(buf, format="PNG", optimize=True)
        if buf.tell() <= max_bytes:
            return buf.getvalue()
    return buf.getvalue()  # smallest we achieved; caller asserts the ceiling


def process_card(png_bytes: bytes, preset: dict) -> bytes:
    img = _flatten_on_bg(Image.open(io.BytesIO(png_bytes)), preset.get("bg", "#0d0608"))
    img = _crop_to_aspect(img, preset["out_w"], preset["out_h"])
    img = img.resize((preset["out_w"], preset["out_h"]), Image.LANCZOS)
    img = ImageOps.autocontrast(img, cutoff=1)

    max_bytes = preset["max_bytes"]
    for quality in range(preset["quality"], preset["min_quality"] - 1, -5):
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=quality, optimize=True)
        if buf.tell() <= max_bytes:
            return buf.getvalue()
    return buf.getvalue()


def process_asset(asset_type: str, png_bytes: bytes, preset: dict) -> bytes:
    if asset_type == "icon":
        return process_icon(png_bytes, preset)
    if asset_type == "card":
        return process_card(png_bytes, preset)
    raise ValueError(f"unknown asset type: {asset_type}")


def ext_for(asset_type: str, preset: dict) -> str:
    return "png" if preset["format"] == "png" else "jpg"


def _load_presets() -> dict:
    import json
    return json.loads((Path(__file__).resolve().parent / "style-presets.json").read_text("utf-8"))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--asset", choices=["icon", "card"], required=True)
    ap.add_argument("--reprocess", metavar="DIR", help="batch-reprocess *.png in a dir, in place")
    ap.add_argument("src", nargs="?")
    ap.add_argument("dst", nargs="?")
    args = ap.parse_args()

    preset = _load_presets()["assets"][args.asset]

    if args.reprocess:
        d = Path(args.reprocess)
        n = 0
        for p in sorted(d.glob("*.png")):
            out = process_asset(args.asset, p.read_bytes(), preset)
            outp = p.with_suffix("." + ext_for(args.asset, preset))
            outp.write_bytes(out)
            n += 1
            print(f"  {p.name} -> {outp.name}  ({len(out)//1024}KB)")
        print(f"reprocessed {n} files")
        return 0

    if not (args.src and args.dst):
        ap.error("need src and dst (or --reprocess DIR)")
    out = process_asset(args.asset, Path(args.src).read_bytes(), preset)
    Path(args.dst).write_bytes(out)
    print(f"{args.dst}  ({len(out)//1024}KB, limit {preset['max_bytes']//1024}KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
