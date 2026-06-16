#!/usr/bin/env python3
"""
generate.py — offline dual-GPU batch generator for R1 app icons + card art.

Talks DIRECTLY to two ComfyUI instances (one per external GPU), bypassing the
gateway runtime path (auth / rate-limit / queue) which is irrelevant
for author-controlled batch work. Reuses the workflow template + poll loop from
backend/routes/image.py.

Launch the two ComfyUI instances out of band first, pinned to the IDLE EXTERNAL
cards by PCI-bus index (8188/8189 on this host are the busy internal 4080/4070ti):
    $env:CUDA_DEVICE_ORDER="PCI_BUS_ID"; $env:CUDA_VISIBLE_DEVICES="2"; python main.py --base-directory E:/ComfyUI_Files --port 8190   # RTX 5060 Ti
    $env:CUDA_DEVICE_ORDER="PCI_BUS_ID"; $env:CUDA_VISIBLE_DEVICES="3"; python main.py --base-directory E:/ComfyUI_Files --port 8191   # RTX 4060 Ti

Then, e.g.:
    python generate.py --pilot --model hidream-fast --dry-run     # plan only, 0 compute
    python generate.py --pilot --model hidream-full               # 10-app pilot -> pilot/
    python generate.py --model hidream-full --asset-type icon     # full run, icons
    python generate.py --resume                                   # pick up where it stopped
"""

import argparse
import asyncio
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path

import httpx

import postprocess

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
PRESETS = json.loads((HERE / "style-presets.json").read_text("utf-8"))
APPS = json.loads((HERE / "apps.json").read_text("utf-8"))

# All 4 cards as dedicated keep-alive'd primaries (one ComfyUI per GPU, --reserve-vram 3):
#   8190=5060ti(GPU2)  8191=4060ti(GPU3)  8192=4070ti(GPU1)  8193=4080(GPU0)
# Each keepalive-819x.ps1 pins its card via CUDA_VISIBLE_DEVICES. Run with --no-opportunistic.
# To drop a card on request, kill its keepalive + ComfyUI and remove its endpoint (or use --endpoints).
DEFAULT_ENDPOINTS = [
    {"url": "http://127.0.0.1:8190", "gpu": "5060ti"},
    {"url": "http://127.0.0.1:8191", "gpu": "4060ti"},
    {"url": "http://127.0.0.1:8192", "gpu": "4070ti"},
    {"url": "http://127.0.0.1:8193", "gpu": "4080"},
]
OPPORTUNISTIC_ENDPOINTS = [
    {"url": "http://127.0.0.1:8188", "gpu": "4080"},
    {"url": "http://127.0.0.1:8189", "gpu": "4070ti"},
]
MAX_RETRIES = 2
MIN_FREE_GB = 8.0       # below this an endpoint's GPU is treated as busy
OPP_MIN_FREE_GB = 11.0  # a borrowed internal card must have at least this much free to grab
OPP_POLL_S = 45.0       # how often the supervisor re-checks borrowable cards
STALL_TIMEOUT_S = 900.0 # abort if no job completes in this window (crashed-endpoint guard)
UI_HINT = re.compile(r"\b(ptt|scroll|tap|hold|press|swipe|button|wheel)\b.*", re.I)


# ── prompt building ────────────────────────────────────────────────────────

def subject_of(app: dict) -> str:
    """The icon subject: a curated icon_subject when present (authored per app for
    clean, on-brand icons), else distilled from the description as a fallback."""
    if app.get("icon_subject"):
        return app["icon_subject"].strip()
    desc = (app.get("description") or app["name"].replace("-", " ")).strip()
    desc = desc.split("|")[0]
    desc = UI_HINT.sub("", desc)             # drop trailing UI instructions
    desc = re.sub(r"[·•\-—–]+", " ", desc)
    desc = re.sub(r"\s+", " ", desc).strip(" .,:")
    words = desc.split()
    if len(words) > 14:
        desc = " ".join(words[:14])
    return desc or app["name"].replace("-", " ")


def build_prompt(app: dict, asset: str = "icon", model: dict | None = None) -> tuple[str, str]:
    accent = PRESETS["style_keys"].get(app["style_key"], PRESETS["style_keys"]["Utility"])
    subject = subject_of(app)
    if asset == "card":
        positive = (
            f"{PRESETS['card_house_style']}, {accent}, depicting {subject}, "
            f"dark background, vertical poster, no lettering, no words"
        )
        return positive, PRESETS["negative_card"]
    # A LoRA-specific trigger token (e.g. IconsRedmond's "icredm") only helps when that LoRA
    # is loaded for icons; harmless-to-omit, so it lives on the model preset, not the base style.
    trigger = (model or {}).get("icon_trigger", "")
    lead = f"{trigger}, " if trigger else ""
    # Weight the background hard: the category accent otherwise bleeds into the backdrop and a
    # light/mid bg survives postprocess (opaque render, no alpha to composite). (term:1.5) is
    # ComfyUI CLIPTextEncode attention weighting.
    positive = (
        f"{lead}{PRESETS['house_style']}, {accent} colored subject, icon of {subject}, "
        f"flat icon design, (one single bold focal symbol:1.2), simple uncluttered, "
        f"(solid pure black background:1.8), (plain black backdrop:1.4), no lettering, no words"
    )
    return positive, PRESETS["negative"]


# ── ComfyUI workflow ─────────────────────────────────────────────────────────
# Two loader graphs, picked by model["loader"]:
#   "hidream"    -> UNETLoader + QuadrupleCLIPLoader + VAELoader + ModelSamplingSD3
#                   (16-ch SD3-style latent). This is what's installed on this host.
#   "checkpoint" -> the all-in-one CheckpointLoaderSimple graph from image.py,
#                   kept for a future drop-in FLUX/SDXL .safetensors checkpoint.

def build_workflow(prompt: str, negative: str, w: int, h: int, model: dict, seed: int,
                   asset: str = "icon") -> dict:
    if model.get("loader") == "hidream":
        return _hidream_workflow(prompt, negative, w, h, model, seed)
    return _checkpoint_workflow(prompt, negative, w, h, model, seed, asset)


def _hidream_workflow(prompt: str, negative: str, w: int, h: int, model: dict, seed: int) -> dict:
    # HiDream loads the diffusion model, four text encoders and the VAE separately;
    # ModelSamplingSD3 applies the flow-matching shift before sampling.
    c = model["clips"]
    return {
        "1": {"class_type": "UNETLoader",
              "inputs": {"unet_name": model["unet"],
                         "weight_dtype": model.get("weight_dtype", "default")}},
        "2": {"class_type": "QuadrupleCLIPLoader",
              "inputs": {"clip_name1": c[0], "clip_name2": c[1],
                         "clip_name3": c[2], "clip_name4": c[3]}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": model["vae"]}},
        "4": {"class_type": "ModelSamplingSD3",
              "inputs": {"model": ["1", 0], "shift": model.get("shift", 3.0)}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["2", 0]}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["2", 0]}},
        "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "8": {"class_type": "KSampler",
              "inputs": {"seed": seed, "steps": model["steps"], "cfg": model["cfg"],
                         "sampler_name": model["sampler"], "scheduler": model["scheduler"],
                         "denoise": 1.0, "model": ["4", 0],
                         "positive": ["5", 0], "negative": ["6", 0], "latent_image": ["7", 0]}},
        "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
        # Unique prefix per submission: a warm ComfyUI fully-caches a re-submitted identical
        # workflow (incl. SaveImage) and returns success with EMPTY outputs, hanging our poll.
        # Varying the prefix forces SaveImage to re-run so /history always has the image.
        "10": {"class_type": "SaveImage", "inputs": {"images": ["9", 0], "filename_prefix": f"iconbatch_{time.time_ns()}"}},
    }


def _checkpoint_workflow(prompt: str, negative: str, w: int, h: int, model: dict, seed: int,
                         asset: str = "icon") -> dict:
    wf = {
        "1": {"class_type": "CheckpointLoaderSimple",
              "inputs": {"ckpt_name": model["ckpt"]}},
    }
    model_ref, clip_ref = ["1", 0], ["1", 1]
    # LoRA stack, chained in order: model["loras"] applies to every asset (e.g. the step-distill
    # speed LoRA); model["icon_loras"] applies to icons only (e.g. an icon-tuned style LoRA).
    # Legacy single model["lora"] is still honored.
    loras = list(model.get("loras") or [])
    if asset == "icon":
        loras += list(model.get("icon_loras") or [])
    if not model.get("loras") and model.get("lora"):
        loras.insert(0, {"name": model["lora"], "strength": model.get("lora_strength", 0.8)})
    for i, lo in enumerate(loras):
        nid = f"1l{i}"
        s = lo.get("strength", 0.8)
        wf[nid] = {"class_type": "LoraLoader",
                   "inputs": {"lora_name": lo["name"],
                              "strength_model": s, "strength_clip": s,
                              "model": model_ref, "clip": clip_ref}}
        model_ref, clip_ref = [nid, 0], [nid, 1]
    wf.update({
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": clip_ref}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": clip_ref}},
        "4": {"class_type": "EmptyLatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "5": {"class_type": "KSampler",
              "inputs": {"seed": seed, "steps": model["steps"], "cfg": model["cfg"],
                         "sampler_name": model["sampler"], "scheduler": model["scheduler"],
                         "denoise": 1.0, "model": model_ref,
                         "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0]}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": f"iconbatch_{time.time_ns()}"}},
    })
    return wf


async def run_comfyui(client: httpx.AsyncClient, base_url: str, workflow: dict,
                      poll_interval: float, max_seconds: int = 600) -> bytes:
    # Per-call timeouts so a crashed/hung ComfyUI raises fast instead of blocking the worker
    # indefinitely (a dead endpoint refuses → instant raise; a hung one trips these).
    resp = await client.post(f"{base_url}/prompt", json={"prompt": workflow}, timeout=30.0)
    resp.raise_for_status()
    prompt_id = resp.json()["prompt_id"]
    for _ in range(int(max_seconds / poll_interval)):
        await asyncio.sleep(poll_interval)
        hist = await client.get(f"{base_url}/history/{prompt_id}", timeout=30.0)
        if hist.status_code == 200 and hist.json():
            data = hist.json().get(prompt_id, {})
            for node_out in data.get("outputs", {}).values():
                images = node_out.get("images", [])
                if images:
                    img = await client.get(f"{base_url}/view", params={
                        "filename": images[0]["filename"],
                        "subfolder": images[0].get("subfolder", ""),
                        "type": images[0].get("type", "output"),
                    }, timeout=180.0)
                    img.raise_for_status()
                    return img.content
            # Completed but produced no image (e.g. a fully-cached re-submit) — fail fast and
            # retry rather than polling to the full timeout.
            if data.get("status", {}).get("completed"):
                raise RuntimeError("ComfyUI finished with no image output")
    raise RuntimeError(f"ComfyUI timed out after {max_seconds}s")


# ── job planning ───────────────────────────────────────────────────────────

SEED_SALT = 0  # set from --seed-salt; salt=0 preserves the original deterministic seed

def seed_for(app: str, asset: str) -> int:
    key = f"{app}:{asset}" if not SEED_SALT else f"{app}:{asset}:{SEED_SALT}"
    return int(hashlib.sha256(key.encode()).hexdigest(), 16) % (2 ** 32)


def out_paths(app: dict, asset: str, model_name: str, pilot: bool) -> list[Path]:
    """Where the finished asset is written. Pilot -> isolated pilot/ dir only."""
    ext = postprocess.ext_for(asset, PRESETS["assets"][asset])
    if pilot:
        return [HERE / "pilot" / model_name / f"{app['name']}.{asset}.{ext}"]
    paths = [HERE / "assets" / f"{asset}s" / f"{app['name']}.{ext}"]
    if app["built"] and app["dir"]:
        paths.append(REPO / app["dir"] / f"{asset}.{ext}")
    return paths


def select_apps(args) -> list[dict]:
    if args.pilot:
        if args.apps:                       # let --apps target arbitrary apps in isolation
            wanted = {s.strip() for s in args.apps.split(",")}
            apps = [a for a in APPS if a["name"] in wanted]
        else:
            names = set(PRESETS["pilot_apps"])
            apps = [a for a in APPS if a["name"] in names]
        return apps[: args.limit] if args.limit else apps
    apps = APPS
    if args.built_only:
        apps = [a for a in apps if a["built"]]
    if args.category:
        apps = [a for a in apps if a["style_key"].lower() == args.category.lower()]
    if args.apps:
        wanted = {s.strip() for s in args.apps.split(",")}
        apps = [a for a in apps if a["name"] in wanted]
    if args.limit:
        apps = apps[: args.limit]
    return apps


# ── progress (flat dict keyed "app|asset|model", atomic writes) ────────────

class Progress:
    def __init__(self, path: Path):
        self.path = path
        self.lock = asyncio.Lock()
        self.data = json.loads(path.read_text("utf-8")) if path.exists() else {}

    @staticmethod
    def key(app: str, asset: str, model: str) -> str:
        return f"{app}|{asset}|{model}"

    def get(self, app, asset, model) -> dict:
        return self.data.get(self.key(app, asset, model), {})

    def _flush(self):
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), "utf-8")
        os.replace(tmp, self.path)

    def seed_pending(self, jobs, model):
        """One-shot: mark every planned job 'pending' so the monitor has a denominator."""
        for app, asset in jobs:
            k = self.key(app["name"], asset, model)
            self.data.setdefault(k, {"app": app["name"], "asset": asset, "model": model})
            self.data[k].setdefault("status", "pending")
        self._flush()

    async def set(self, app, asset, model, **fields):
        async with self.lock:
            k = self.key(app, asset, model)
            self.data.setdefault(k, {"app": app, "asset": asset, "model": model})
            self.data[k].update(fields)
            self._flush()


# ── worker ─────────────────────────────────────────────────────────────────

async def worker(endpoint, queue, progress, model, model_name, pilot):
    """Drain jobs until cancelled. A borrowed (opportunistic) worker steps off the moment a
    job fails — a failure on an internal card almost always means its owner reclaimed it —
    requeuing the job for another worker rather than hammering a now-busy GPU."""
    async with httpx.AsyncClient(timeout=600.0) as client:
        while True:
            app, asset = await queue.get()
            try:
                result = await process_one(client, endpoint, app, asset, progress, model, model_name, pilot)
                if result == "down":
                    await progress.set(app["name"], asset, model_name,
                                       status="pending", gpu=None, error="endpoint down — requeued")
                    await queue.put((app, asset))
                    if endpoint.get("opportunistic"):
                        print(f"[{endpoint['gpu']}] borrowed endpoint gone — stepped off")
                        return
                    print(f"[{endpoint['gpu']}] endpoint down — requeued {app['name']} {asset}, "
                          f"waiting for restart")
                    await asyncio.sleep(10)            # let the keep-alive restore ComfyUI, then retry
                elif result == "failed" and endpoint.get("opportunistic"):
                    await progress.set(app["name"], asset, model_name,
                                       status="pending", gpu=None,
                                       error="requeued: borrowed GPU stepped off")
                    await queue.put((app, asset))
                    print(f"[{endpoint['gpu']}] borrowed GPU failed a job — stepped off, "
                          f"requeued {app['name']} {asset}")
                    return
            finally:
                queue.task_done()


async def process_one(client, endpoint, app, asset, progress, model, model_name, pilot):
    preset = PRESETS["assets"][asset]
    positive, negative = build_prompt(app, asset, model)
    seed = seed_for(app["name"], asset)
    targets = out_paths(app, asset, model_name, pilot)
    await progress.set(app["name"], asset, model_name, status="generating",
                       gpu=endpoint["gpu"], seed=seed, prompt=positive)
    t0 = time.time()
    last_exc = None
    for attempt in range(1, MAX_RETRIES + 2):
        try:
            wf = build_workflow(positive, negative, preset["gen_w"], preset["gen_h"], model, seed, asset)
            png = await run_comfyui(client, endpoint["url"], wf, model["poll_interval"])
            out_bytes = postprocess.process_asset(asset, png, preset)
            if len(out_bytes) > preset["max_bytes"]:
                raise RuntimeError(f"{len(out_bytes)}B exceeds {preset['max_bytes']}B ceiling")
            for p in targets:
                p.parent.mkdir(parents=True, exist_ok=True)
                tmp = p.with_suffix(p.suffix + ".tmp")
                tmp.write_bytes(out_bytes)
                os.replace(tmp, p)
            await progress.set(app["name"], asset, model_name, status="done",
                               out=str(targets[-1]), bytes=len(out_bytes),
                               attempts=attempt, ms=int((time.time() - t0) * 1000), error=None)
            print(f"[{endpoint['gpu']}] done  {app['name']} {asset} "
                  f"({len(out_bytes)//1024}KB, {int(time.time()-t0)}s)")
            return "ok"
        except Exception as e:                              # noqa: BLE001 — never abort the run
            last_exc = e
            if attempt < MAX_RETRIES + 1:
                await asyncio.sleep(1.5)
    if isinstance(last_exc, (httpx.ConnectError, httpx.ConnectTimeout)):
        return "down"                  # endpoint crashed — caller requeues, never marks failed
    await progress.set(app["name"], asset, model_name, status="failed",
                       attempts=MAX_RETRIES + 1, error=str(last_exc)[:300])
    print(f"[{endpoint['gpu']}] FAIL  {app['name']} {asset}: {last_exc}", file=sys.stderr)
    return "failed"


# ── orchestration ──────────────────────────────────────────────────────────

def parse_endpoints(args) -> list[dict]:
    raw = args.endpoints or os.getenv("COMFY_ENDPOINTS", "")
    if not raw:
        return [dict(e) for e in DEFAULT_ENDPOINTS]
    eps = []
    for i, url in enumerate(raw.split(",")):
        url = url.strip()
        if url:
            eps.append({"url": url, "gpu": f"gpu{i}"})
    return eps


def parse_opportunistic(args) -> list[dict]:
    """Internal GPUs to borrow while idle. Off when --endpoints is explicit or --no-opportunistic."""
    if args.no_opportunistic or args.endpoints:
        return []
    if args.opportunistic:
        eps = []
        for i, url in enumerate(args.opportunistic.split(",")):
            url = url.strip()
            if url:
                eps.append({"url": url, "gpu": f"opp{i}"})
        return eps
    return [dict(e) for e in OPPORTUNISTIC_ENDPOINTS]


async def endpoint_free(client, ep, min_free) -> bool:
    """True iff the endpoint is reachable and its GPU has >= min_free GB free right now."""
    try:
        r = await client.get(f"{ep['url']}/system_stats")
        r.raise_for_status()
        dev = (r.json().get("devices") or [{}])[0]
        ep["device"] = dev.get("name", "?")
        return dev.get("vram_free", 0) / 1e9 >= min_free
    except Exception:                                       # noqa: BLE001
        return False


async def supervisor(opp_eps, active, queue, progress, model, model_name, pilot, min_free, poll):
    """Borrow idle internal GPUs: poll each not-yet-active opportunistic endpoint and, when it
    has >= min_free GB free, spin up an in-process worker that drains the shared queue. Prune
    borrowed workers that stepped off so they can be re-grabbed if their card frees again.
    Returns once the queue is empty (no more work to hand out)."""
    if not opp_eps:
        return
    opp_urls = {e["url"] for e in opp_eps}
    async with httpx.AsyncClient(timeout=10.0) as client:
        while True:
            for url in [u for u, t in active.items() if u in opp_urls and t.done()]:
                del active[url]
            if queue.empty():
                return
            for ep in opp_eps:
                if ep["url"] in active:
                    continue
                if await endpoint_free(client, ep, min_free):
                    ep["opportunistic"] = True
                    active[ep["url"]] = asyncio.create_task(
                        worker(ep, queue, progress, model, model_name, pilot))
                    print(f"[supervisor] borrowing {ep['gpu']} {ep['url']} "
                          f"({ep.get('device', '?')}, free>={min_free:.0f}GB)")
            await asyncio.sleep(poll)


async def watchdog(progress, model_name, queue, stall_timeout) -> bool:
    """Abort loudly if no job completes within stall_timeout while work remains. Without this a
    crashed endpoint hangs the whole run silently (queue.join never returns). Returns True iff it
    tripped, so run() reports the stall and exits non-zero instead of blocking forever."""
    def done_count():
        return sum(1 for v in progress.data.values()
                   if v.get("model") == model_name and v.get("status") == "done")
    last, last_change = done_count(), time.time()
    while True:
        await asyncio.sleep(30)
        if queue.empty():
            return False
        now = done_count()
        if now != last:
            last, last_change = now, time.time()
        elif time.time() - last_change > stall_timeout:
            print(f"\nWATCHDOG: no job completed in {int(stall_timeout)}s with "
                  f"{queue.qsize()} job(s) left — endpoint likely crashed. Aborting.",
                  file=sys.stderr)
            return True


def asset_types(args) -> list[str]:
    return {"icon": ["icon"], "card": ["card"], "both": ["icon", "card"]}[args.asset_type]


async def preflight(endpoints, min_free, allow_busy) -> bool:
    """Confirm each endpoint really is its expected external GPU before spending compute.

    The guard's job is to keep batch work off the busy internal 4080/4070ti. Free VRAM
    alone is an unreliable signal: once HiDream (~30GB of weights) is warm it leaves a
    16GB card with <8GB free, so a free-VRAM-only check false-positives on our OWN model.
    So: if /system_stats reports the card the endpoint expects (the digits in its gpu
    hint, e.g. '5060ti' -> '5060'), accept it regardless of free VRAM; only fall back to
    the free-VRAM idle heuristic when the endpoint carries no name expectation."""
    ok = True
    print("Preflight — confirming target GPUs:")
    async with httpx.AsyncClient(timeout=10.0) as client:
        for ep in endpoints:
            try:
                r = await client.get(f"{ep['url']}/system_stats")
                r.raise_for_status()
                dev = (r.json().get("devices") or [{}])[0]
                name, free = dev.get("name", "?"), dev.get("vram_free", 0) / 1e9
                ep["device"] = name
                m = re.search(r"\d{4}", ep.get("gpu", ""))
                matched = bool(m and m.group(0) in name.replace(" ", ""))
                idle = matched or free >= min_free
                ok = ok and idle
                tag = "ready (card matched)" if matched else ("ready" if idle else "BUSY")
                print(f"  {ep['url']} [{ep['gpu']}] -> {name}  free={free:.1f}GB  [{tag}]")
            except Exception as e:                          # noqa: BLE001
                ok = False
                print(f"  {ep['url']} [{ep['gpu']}] -> UNREACHABLE: {e}", file=sys.stderr)
    if not ok and not allow_busy:
        print("\nPreflight FAILED: an endpoint is unreachable, or it isn't the expected "
              f"external card and has <{min_free}GB free. On this host 8188/8189 are the "
              "busy internal 4080/4070ti — point --endpoints at the idle external cards "
              "(e.g. 8190/8191), or pass --allow-busy to override.", file=sys.stderr)
    return ok or allow_busy


async def run(args) -> int:
    global SEED_SALT
    SEED_SALT = args.seed_salt
    model_name = args.model
    model = PRESETS["models"][model_name]
    endpoints = parse_endpoints(args)
    apps = select_apps(args)
    assets = asset_types(args)
    progress_path = (HERE / "pilot" / "progress.json") if args.pilot else (HERE / "progress.json")
    progress_path.parent.mkdir(parents=True, exist_ok=True)
    progress = Progress(progress_path)

    jobs = []
    for app in apps:
        for asset in assets:
            rec = progress.get(app["name"], asset, model_name)
            done = rec.get("status") == "done" and rec.get("out") and Path(rec["out"]).exists()
            if done and not args.force:
                continue
            jobs.append((app, asset))

    print(f"model={model_name}  endpoints={[e['url'] for e in endpoints]}  "
          f"apps={len(apps)}  assets={assets}  jobs={len(jobs)}  "
          f"{'PILOT' if args.pilot else 'FULL'}")

    if args.dry_run:
        for app, asset in jobs:
            pos, _ = build_prompt(app, asset, model)
            tgt = " , ".join(str(p.relative_to(REPO)) for p in out_paths(app, asset, model_name, args.pilot))
            print(f"\n• {app['name']} [{asset}] seed={seed_for(app['name'], asset)} "
                  f"style={app['style_key']}\n  -> {tgt}\n  PROMPT: {pos}")
        print(f"\nDRY RUN — {len(jobs)} jobs planned, 0 generated.")
        return 0

    if not await preflight(endpoints, args.min_free, args.allow_busy):
        return 2

    progress.seed_pending(jobs, model_name)   # denominator for monitor.py

    queue: asyncio.Queue = asyncio.Queue()
    for j in jobs:
        queue.put_nowait(j)

    opp_eps = parse_opportunistic(args)
    if opp_eps:
        print(f"primary={[e['gpu'] for e in endpoints]}  "
              f"borrow-when-free={[e['gpu'] for e in opp_eps]} "
              f"(>= {args.opportunistic_min_free:.0f}GB free, polled every {int(OPP_POLL_S)}s)")
    active = {ep["url"]: asyncio.create_task(
                  worker(ep, queue, progress, model, model_name, args.pilot))
              for ep in endpoints}
    sup = asyncio.create_task(
        supervisor(opp_eps, active, queue, progress, model, model_name, args.pilot,
                   args.opportunistic_min_free, OPP_POLL_S))

    t0 = time.time()
    join_task = asyncio.create_task(queue.join())   # done when all jobs (incl requeues) finish
    wd_task = asyncio.create_task(watchdog(progress, model_name, queue, args.stall_timeout))
    await asyncio.wait({join_task, wd_task}, return_when=asyncio.FIRST_COMPLETED)
    stalled = wd_task.done() and not wd_task.cancelled() and wd_task.result() and not join_task.done()

    sup.cancel()
    workers = list(active.values())
    for t in (join_task, wd_task, sup, *workers):
        t.cancel()
    await asyncio.gather(join_task, wd_task, sup, *workers, return_exceptions=True)

    done = sum(1 for v in progress.data.values()
               if v.get("model") == model_name and v.get("status") == "done")
    failed = [v for v in progress.data.values()
              if v.get("model") == model_name and v.get("status") == "failed"]
    state = "STALLED — aborted" if stalled else "Finished"
    print(f"\n{state} in {int(time.time()-t0)}s — {done} done, {len(failed)} failed, "
          f"{queue.qsize()} unfinished.")
    for v in failed:
        print(f"  FAILED {v['app']} {v['asset']}: {v.get('error')}", file=sys.stderr)
    return 3 if stalled else (1 if failed else 0)


def main() -> int:
    ap = argparse.ArgumentParser(description="Dual-GPU batch icon/card generator for R1 apps")
    ap.add_argument("--model", default="hidream-full", choices=list(PRESETS["models"]))
    ap.add_argument("--seed-salt", type=int, default=0, help="vary the deterministic seed for re-rolls")
    ap.add_argument("--asset-type", default="both", choices=["icon", "card", "both"])
    ap.add_argument("--pilot", action="store_true", help="only the pilot apps, write to pilot/ (no repo writes)")
    ap.add_argument("--built-only", action="store_true", help="skip idea apps with no directory")
    ap.add_argument("--category", help="filter by style key, e.g. 'Health & Wellness'")
    ap.add_argument("--apps", help="comma-separated app names")
    ap.add_argument("--limit", type=int, help="cap number of apps (after filters)")
    ap.add_argument("--endpoints", help="comma-separated primary ComfyUI base URLs (else COMFY_ENDPOINTS env / 5060ti default); disables auto-borrow")
    ap.add_argument("--opportunistic", help="comma-separated ComfyUI URLs to borrow while idle (default: internal 4080/4070ti)")
    ap.add_argument("--no-opportunistic", action="store_true", help="do not borrow idle internal GPUs")
    ap.add_argument("--opportunistic-min-free", type=float, default=OPP_MIN_FREE_GB, help="min free GB before borrowing an internal GPU")
    ap.add_argument("--stall-timeout", type=float, default=STALL_TIMEOUT_S, help="abort if no job completes in this many seconds (crashed-endpoint guard)")
    ap.add_argument("--allow-busy", action="store_true", help="skip the free-VRAM preflight guard")
    ap.add_argument("--min-free", type=float, default=MIN_FREE_GB, help="min free GB to treat a GPU as idle")
    ap.add_argument("--resume", action="store_true", help="skip already-done jobs (default behavior)")
    ap.add_argument("--force", action="store_true", help="regenerate even if done")
    ap.add_argument("--dry-run", action="store_true", help="print prompts + targets, generate nothing")
    args = ap.parse_args()
    return asyncio.run(run(args))


if __name__ == "__main__":
    raise SystemExit(main())
