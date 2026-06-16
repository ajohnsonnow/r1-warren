#!/usr/bin/env python3
"""One-off: generate world-clock's icon by submitting directly to ComfyUI, bypassing the
batch worker (which kept dropping this single job into 'generating' limbo). Reuses generate.py's
pure functions so the prompt/workflow/postprocess are identical to the batch."""
import asyncio, json, os, sys, httpx
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    try: _s.reconfigure(encoding="utf-8")
    except Exception: pass

import generate as G
import postprocess

URL = "http://127.0.0.1:8190"
NAME = "world-clock"

async def main():
    app = next(a for a in G.APPS if a["name"] == NAME)
    model = G.PRESETS["models"]["hidream-full"]
    preset = G.PRESETS["assets"]["icon"]
    pos, neg = G.build_prompt(app, "icon")
    seed = G.seed_for(NAME, "icon")
    wf = G.build_workflow(pos, neg, preset["gen_w"], preset["gen_h"], model, seed)
    print(f"submitting {NAME} (seed={seed}) to {URL} ...", flush=True)
    async with httpx.AsyncClient(timeout=600.0) as c:
        png = await G.run_comfyui(c, URL, wf, model["poll_interval"])
    print(f"  raw image: {len(png)} bytes", flush=True)
    out = postprocess.process_asset("icon", png, preset)
    print(f"  postprocessed: {len(out)} bytes (ceiling {preset['max_bytes']})", flush=True)
    targets = G.out_paths(app, "icon", "hidream-full", False)
    for p in targets:
        p.parent.mkdir(parents=True, exist_ok=True)
        tmp = p.with_suffix(p.suffix + ".tmp")
        tmp.write_bytes(out); os.replace(tmp, p)
        print(f"  wrote {p}", flush=True)
    # mark done in progress.json
    pj = G.HERE / "progress.json"
    d = json.loads(pj.read_text("utf-8"))
    k = f"{NAME}|icon|hidream-full"
    d.setdefault(k, {"app": NAME, "asset": "icon", "model": "hidream-full"})
    d[k].update({"status": "done", "out": str(targets[-1]), "bytes": len(out), "error": None})
    pj.write_text(json.dumps(d, indent=2, ensure_ascii=False), "utf-8")
    print("  progress.json -> done", flush=True)
    print("DONE", flush=True)

asyncio.run(main())
