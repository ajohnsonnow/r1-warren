#!/usr/bin/env python3
"""
gen-brand-assets.py — Generate Warren brand assets via ComfyUI/SDXL+Hyper-LoRA.

Outputs:
  assets/images/icon-192.png   (PWA icon, cropped from 512)
  assets/images/icon-512.png   (PWA icon + apple-touch-icon)
  assets/images/og-cover.png   (social share, 1200x630)

Model: SDXL base + Hyper-SDXL-8steps-CFG LoRA (resident in VRAM, ~2s/img)

Usage:
  python tools/gen-brand-assets.py
  python tools/gen-brand-assets.py --endpoint http://127.0.0.1:8193
  python tools/gen-brand-assets.py --dry-run
"""

import argparse
import asyncio
import hashlib
import json
import sys
import time
from io import BytesIO
from pathlib import Path

try:
    import httpx
except ImportError:
    sys.exit("httpx not found — pip install httpx")
try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow not found — pip install Pillow")


REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "assets" / "images"

CHECKPOINT = "sd_xl_base_1.0.safetensors"
LORA = "Hyper-SDXL-8steps-CFG-lora.safetensors"

# Hyper-SDXL: 8 steps, cfg=1.0, dpmpp_sde sampler
STEPS = 8
CFG = 1.0
SAMPLER = "dpmpp_sde"
SCHEDULER = "karras"

NEGATIVE = (
    "text, words, letters, watermark, signature, ui, buttons, menu, frame, border, "
    "photorealistic, photograph, 3d render, busy, cluttered, intricate detail, "
    "gradient mesh, drop shadow, noise, blurry, low contrast, white background, "
    "light background, jpeg artifacts, nsfw, ugly, deformed"
)

# Warren brand palette: amber #D4841A rabbit on near-black soil #0C0703 with parchment #E8D5A8 accents
ASSETS = [
    {
        "name": "icon-512",
        "out": "icon-512.png",
        "w": 1024, "h": 1024,  # generate native SDXL size, resize to 512
        "save_w": 512, "save_h": 512,
        "prompt": (
            "app icon, single centered symbol, bold flat vector design, thick clean shapes, "
            "amber colored rabbit silhouette, stylized rabbit descending into a dark burrow, "
            "warm amber shape on solid near-black background, sticker style, "
            "professional UI icon, minimal, no text, no words, "
            "(one single bold focal symbol:1.2), (solid pure black background:1.8)"
        ),
    },
    {
        "name": "og-cover",
        "out": "og-cover.png",
        "w": 1216, "h": 640,  # close to 1200x630, multiples of 64
        "save_w": 1200, "save_h": 630,
        "prompt": (
            "key art, bold graphic illustration, dramatic dark background, "
            "rabbit silhouette descending into a luminous underground warren, "
            "glowing amber light from burrow entrance, dark soil texture, "
            "warm amber glow, roots and tunnels, cinematic lighting, "
            "high contrast, limited palette, wide landscape banner, atmospheric, "
            "poster style, no text, no words, no letters"
        ),
    },
]


def _seed(name: str) -> int:
    return int(hashlib.sha256(name.encode()).hexdigest(), 16) % (2 ** 32)


def _build_sdxl_workflow(prompt: str, negative: str, w: int, h: int, seed: int) -> dict:
    ts = time.time_ns()
    return {
        "1": {
            "class_type": "CheckpointLoaderSimple",
            "inputs": {"ckpt_name": CHECKPOINT},
        },
        "2": {
            "class_type": "LoraLoader",
            "inputs": {
                "model": ["1", 0],
                "clip": ["1", 1],
                "lora_name": LORA,
                "strength_model": 1.0,
                "strength_clip": 1.0,
            },
        },
        "3": {
            "class_type": "CLIPTextEncode",
            "inputs": {"text": prompt, "clip": ["2", 1]},
        },
        "4": {
            "class_type": "CLIPTextEncode",
            "inputs": {"text": negative, "clip": ["2", 1]},
        },
        "5": {
            "class_type": "EmptyLatentImage",
            "inputs": {"width": w, "height": h, "batch_size": 1},
        },
        "6": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": STEPS,
                "cfg": CFG,
                "sampler_name": SAMPLER,
                "scheduler": SCHEDULER,
                "denoise": 1.0,
                "model": ["2", 0],
                "positive": ["3", 0],
                "negative": ["4", 0],
                "latent_image": ["5", 0],
            },
        },
        "7": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["6", 0], "vae": ["1", 2]},
        },
        "8": {
            "class_type": "SaveImage",
            "inputs": {"images": ["7", 0], "filename_prefix": f"warren_brand_{ts}"},
        },
    }


async def run_comfyui(client: httpx.AsyncClient, base_url: str, workflow: dict,
                      poll_interval: float = 2.0, max_seconds: int = 120) -> bytes:
    resp = await client.post(f"{base_url}/prompt", json={"prompt": workflow}, timeout=30.0)
    resp.raise_for_status()
    prompt_id = resp.json()["prompt_id"]
    print(f"  queued {prompt_id[:8]}… polling every {poll_interval}s")
    for i in range(int(max_seconds / poll_interval)):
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
                    }, timeout=60.0)
                    img.raise_for_status()
                    return img.content
            if data.get("status", {}).get("completed"):
                raise RuntimeError("ComfyUI finished with no image output")
        if i % 10 == 9:
            elapsed = (i + 1) * poll_interval
            print(f"  still waiting… {elapsed:.0f}s elapsed")
    raise RuntimeError(f"ComfyUI timed out after {max_seconds}s")


async def generate_one(client: httpx.AsyncClient, base_url: str, asset: dict, dry_run: bool) -> None:
    name = asset["name"]
    seed = _seed(name)
    gen_w, gen_h = asset["w"], asset["h"]
    save_w, save_h = asset["save_w"], asset["save_h"]
    print(f"\n[{name}]  gen={gen_w}x{gen_h} -> save={save_w}x{save_h}  seed={seed}")
    print(f"  {asset['prompt'][:100]}…")
    if dry_run:
        print("  DRY RUN — skipping")
        return
    workflow = _build_sdxl_workflow(asset["prompt"], NEGATIVE, gen_w, gen_h, seed)
    raw = await run_comfyui(client, base_url, workflow)
    img = Image.open(BytesIO(raw)).convert("RGB")
    if (img.width, img.height) != (save_w, save_h):
        img = img.resize((save_w, save_h), Image.LANCZOS)
    out_path = OUT_DIR / asset["out"]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path), "PNG", optimize=True)
    print(f"  saved -> {out_path}")


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--endpoint", default="http://127.0.0.1:8193")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    base_url = args.endpoint.rstrip("/")

    print(f"Warren brand assets  endpoint={base_url}  model=sdxl+hyper-{STEPS}step")
    print(f"  output: {OUT_DIR}")

    if not args.dry_run:
        try:
            async with httpx.AsyncClient() as probe:
                r = await probe.get(f"{base_url}/system_stats", timeout=5.0)
                r.raise_for_status()
            print("  ComfyUI: reachable")
        except Exception as e:
            sys.exit(f"Cannot reach ComfyUI at {base_url}: {e}")

    async with httpx.AsyncClient() as client:
        for asset in ASSETS:
            await generate_one(client, base_url, asset, args.dry_run)

    if not args.dry_run:
        src = OUT_DIR / "icon-512.png"
        dst = OUT_DIR / "icon-192.png"
        if src.exists():
            img = Image.open(str(src))
            img = img.resize((192, 192), Image.LANCZOS)
            img.save(str(dst), "PNG", optimize=True)
            print(f"\n[icon-192]  resized from icon-512 -> {dst}")

    print("\nDone.")


if __name__ == "__main__":
    asyncio.run(main())
