#!/usr/bin/env python3
"""SDXL quality gate: render a few representative apps (icon + card) by submitting DIRECTLY to
one ComfyUI endpoint's queue, bypassing the worker/progress machinery so it can run alongside a
live HiDream batch without racing progress.json. Writes raw 1024 renders + final tiny assets to
gate/<model>/ for eyeballing. Does NOT touch assets/ or progress.json.

  python _gate_sdxl.py --model sdxl-icon --endpoint http://127.0.0.1:8193 \
      --apps chess-coach breath-coach doom-r1 contract-scan fractal-cam
"""
import argparse, asyncio, json, sys
from pathlib import Path

import httpx

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import generate as g          # noqa: E402
import postprocess            # noqa: E402

APPS = {a["name"]: a for a in json.loads((HERE / "apps.json").read_text("utf-8"))}


async def render(client, base_url, app, asset, model, outdir):
    preset = g.PRESETS["assets"][asset]
    pos, neg = g.build_prompt(app, asset, model)
    seed = g.seed_for(app["name"], asset)
    wf = g.build_workflow(pos, neg, preset["gen_w"], preset["gen_h"], model, seed, asset)
    raw = await g.run_comfyui(client, base_url, wf, model["poll_interval"], max_seconds=300)
    (outdir / f"{app['name']}.{asset}.raw.png").write_bytes(raw)
    final = postprocess.process_asset(asset, raw, preset)
    ext = postprocess.ext_for(asset, preset)
    (outdir / f"{app['name']}.{asset}.{ext}").write_bytes(final)
    return len(final)


async def main(a):
    import copy
    model = copy.deepcopy(g.PRESETS["models"][a.model])
    # Tuning override: dial the icon LoRA strength (0 drops it entirely) to compare looks.
    if a.icon_lora_strength is not None:
        if a.icon_lora_strength <= 0:
            model["icon_loras"] = []
        else:
            for lo in model.get("icon_loras", []):
                lo["strength"] = a.icon_lora_strength
    outdir = HERE / "gate" / (a.tag or a.model)
    outdir.mkdir(parents=True, exist_ok=True)
    async def one(client, name, asset):
        app = APPS.get(name)
        if not app:
            print(f"  ! {name}: not in apps.json — skipped"); return
        try:
            nb = await render(client, a.endpoint, app, asset, model, outdir)
            print(f"  ok {name} {asset:4s} -> {nb} bytes")
        except Exception as e:
            print(f"  FAIL {name} {asset}: {type(e).__name__}: {e}")

    # Submit all renders together so ComfyUI loads SDXL once and runs them back-to-back,
    # rather than swapping HiDream<->SDXL between the live worker's interleaved jobs.
    async with httpx.AsyncClient() as client:
        await asyncio.gather(*(one(client, n, asset) for n in a.apps for asset in a.assets))
    print(f"\nGate renders in: {outdir}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="sdxl-icon")
    ap.add_argument("--endpoint", default="http://127.0.0.1:8193")
    ap.add_argument("--apps", nargs="+",
                    default=["chess-coach", "breath-coach", "doom-r1", "contract-scan", "fractal-cam"])
    ap.add_argument("--assets", nargs="+", default=["icon", "card"])
    ap.add_argument("--icon-lora-strength", type=float, default=None,
                    help="override IconsRedmond strength; 0 drops it")
    ap.add_argument("--tag", default=None, help="output subfolder name (default = model)")
    raise SystemExit(asyncio.run(main(ap.parse_args())))
