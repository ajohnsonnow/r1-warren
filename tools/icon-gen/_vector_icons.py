#!/usr/bin/env python3
"""Hand-drawn flat-vector icons for the ~15 grid-concept apps that SDXL keeps rendering as
busy patterns. Draws a single bold symbol at 512px on the house dark background, in the app's
category accent, then runs through the same postprocess as the batch (128px PNG, <=50KB,
palette-quantized) and writes to assets/icons + the repo app folder. Crisp, on-brand, single-object.

  python _vector_icons.py            # render all, write to assets/icons + repo dirs
  python _vector_icons.py --preview  # write only to audit/vector/ for review
"""
import argparse, io, json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import generate as g          # noqa: E402
import postprocess            # noqa: E402

S = 512
BG = (17, 17, 17)
WHITE = (235, 235, 235)
ACCENT = {
    "Health & Wellness": (29, 158, 117), "Finance": (239, 159, 39),
    "Developer Tools": (55, 138, 221), "Security & Privacy": (226, 75, 74),
    "Creative & Generative": (211, 90, 190), "Vision & Camera": (55, 138, 221),
    "Utility": (99, 153, 34),
}
APPS = {a["name"]: a for a in json.loads((HERE / "apps.json").read_text("utf-8"))}

def font(sz):
    for n in ("arialbd.ttf", "ariblk.ttf", "DejaVuSans-Bold.ttf", "arial.ttf"):
        try: return ImageFont.truetype(n, sz)
        except OSError: continue
    return ImageFont.load_default()

def glyph(d, ch, sz, xy, fill):
    f = font(sz)
    b = d.textbbox((0, 0), ch, font=f)
    d.text((xy[0] - (b[0] + b[2]) / 2, xy[1] - (b[1] + b[3]) / 2), ch, font=f, fill=fill)

def ring(d, cx, cy, r, w, fill):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=fill, width=w)

# ── per-icon drawings (each: draw(d, a) where a = accent rgb) ────────────────
def clapperboard(d, a):
    d.rounded_rectangle([150, 250, 430, 420], 16, fill=(70, 70, 70), outline=WHITE, width=10)
    top = [(150, 250), (430, 250), (430, 200), (150, 200)]
    d.polygon(top, fill=WHITE)
    for i in range(5):
        x = 160 + i * 58
        d.polygon([(x, 200), (x + 30, 200), (x + 12, 250), (x - 18, 250)], fill=(25, 25, 25))
    d.line([150, 250, 430, 250], fill=a, width=6)

def bead(d, a):
    d.ellipse([146, 146, 366, 366], fill=a)
    d.ellipse([226, 226, 286, 286], fill=BG)
    d.arc([170, 170, 300, 300], 200, 300, fill=WHITE, width=14)

def measuring_tape(d, a):
    d.rounded_rectangle([150, 200, 380, 420], 40, fill=a, outline=WHITE, width=10)
    ring(d, 265, 310, 70, 12, WHITE)
    d.ellipse([245, 290, 285, 330], fill=WHITE)
    d.rounded_rectangle([360, 285, 440, 330], 8, fill=WHITE, outline=a, width=6)

def iron(d, a):
    d.polygon([(120, 380), (400, 360), (360, 320), (150, 320)], fill=WHITE)   # sole
    d.pieslice([150, 230, 380, 400], 180, 360, fill=WHITE)                    # body
    d.arc([180, 200, 360, 320], 200, 340, fill=a, width=34)                   # handle
    d.ellipse([238, 350, 262, 374], fill=a)

def fraction(d, a):
    ring(d, 256, 256, 135, 16, WHITE)
    d.pieslice([121, 121, 391, 391], 200, 290, fill=a)
    d.line([150, 256, 362, 256], fill=WHITE, width=18)

def grommet(d, a):
    d.ellipse([121, 121, 391, 391], fill=a)
    d.ellipse([186, 186, 326, 326], fill=BG)
    ring(d, 256, 256, 78, 8, WHITE)

def apple(d, a):
    red = (210, 70, 66)
    d.ellipse([150, 200, 320, 390], fill=red)
    d.ellipse([240, 200, 400, 390], fill=red)
    d.line([276, 200, 286, 140], fill=(120, 80, 50), width=14)
    d.polygon([(286, 150), (340, 120), (330, 170)], fill=a)                   # leaf

def magnifier(d, a, star=False):
    ring(d, 232, 232, 110, 30, WHITE)
    d.line([305, 305, 400, 400], fill=a, width=40)
    if star:
        for ang in range(0, 180, 60):
            dx, dy = 52 * math.cos(math.radians(ang)), 52 * math.sin(math.radians(ang))
            d.line([232 - dx, 232 - dy, 232 + dx, 232 + dy], fill=a, width=14)

def yarn(d, a):
    d.ellipse([146, 146, 366, 366], fill=a)
    for o in (-60, 0, 60):
        d.arc([176 + o, 156, 336 + o, 356], 60, 300, fill=WHITE, width=10)
        d.arc([176, 156 + o, 336, 356 + o], 150, 390, fill=(20, 20, 20), width=8)

def walkie(d, a):
    d.line([300, 190, 335, 90], fill=WHITE, width=16)
    d.ellipse([325, 78, 350, 103], fill=a)
    d.rounded_rectangle([180, 180, 335, 430], 26, fill=a, outline=WHITE, width=10)
    d.rounded_rectangle([205, 210, 312, 268], 8, fill=(20, 20, 20))
    for i in range(3):
        d.line([210, 300 + i * 26, 305, 300 + i * 26], fill=WHITE, width=12)
    d.ellipse([285, 360, 320, 395], fill=WHITE)

def letter_block(d, a, ch="A"):
    d.rounded_rectangle([150, 150, 362, 362], 22, fill=a, outline=WHITE, width=10)
    glyph(d, ch, 210, (256, 256), WHITE)

def scrabble(d, a):
    d.rounded_rectangle([158, 140, 372, 384], 18, fill=(232, 222, 188), outline=(150, 120, 70), width=8)
    glyph(d, "S", 190, (256, 250), (40, 35, 25))
    d.ellipse([330, 330, 352, 352], fill=(40, 35, 25))

def film_reel(d, a):
    ring(d, 256, 256, 145, 26, WHITE)
    d.ellipse([236, 236, 276, 276], fill=WHITE)
    for k in range(5):
        ang = math.radians(k * 72 - 90)
        cx, cy = 256 + 92 * math.cos(ang), 256 + 92 * math.sin(ang)
        d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=a, outline=WHITE, width=8)

def tile(d, a):
    d.polygon([(256, 130), (382, 256), (256, 382), (130, 256)], fill=a, outline=WHITE)
    d.line([256, 130, 382, 256], fill=WHITE, width=12)
    d.line([256, 130, 130, 256], fill=(255, 255, 255), width=12)
    d.polygon([(256, 158), (356, 256), (256, 354), (156, 256)], outline=WHITE, width=4)

DRAW = {
    "animation-frame-chart": clapperboard,
    "bead-pattern-scaler": bead,
    "bra-size-converter": measuring_tape,
    "clothing-care-decoder": iron,
    "decimal-to-fraction": fraction,
    "eyelet-spacing-calc": grommet,
    "food-macro-cam": apple,
    "letter-frequency-analyzer": magnifier,
    "macrame-cord-estimate": yarn,
    "nato-phonetic": walkie,
    "phonetic-alphabet": letter_block,
    "regex-builder": lambda d, a: magnifier(d, a, star=True),
    "scrabble-word-checker": scrabble,
    "stop-motion-sequence": film_reel,
    "tile-counter": tile,
}

def render(name):
    app = APPS[name]
    a = ACCENT.get(app.get("style_key"), ACCENT["Utility"])
    im = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(im)
    DRAW[name](d, a)
    buf = io.BytesIO(); im.save(buf, "PNG")
    preset = g.PRESETS["assets"]["icon"]
    return postprocess.process_asset("icon", buf.getvalue(), preset)

def main(args):
    n = 0
    for name in DRAW:
        out_bytes = render(name)
        if args.preview:
            outdir = HERE / "audit" / "vector"; outdir.mkdir(parents=True, exist_ok=True)
            (outdir / f"{name}.png").write_bytes(out_bytes)
        else:
            for p in g.out_paths(APPS[name], "icon", "sdxl-icon", False):
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(out_bytes)
        n += 1
        print(f"  {name} ({len(out_bytes)} bytes)")
    print(f"rendered {n} vector icons -> {'audit/vector' if args.preview else 'assets/icons + repo dirs'}")
    return 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    raise SystemExit(main(ap.parse_args()))
