#!/usr/bin/env python3
"""
gen-brand-assets.py — Generate the three Warren brand assets via ComfyUI/HiDream.

Outputs:
  assets/images/icon-192.png   (PWA icon, square, cropped from 512)
  assets/images/icon-512.png   (PWA icon + apple-touch-icon)
  assets/images/og-cover.png   (social share, 1200×630)

Usage:
  python tools/gen-brand-assets.py
  python tools/gen-brand-assets.py --endpoint http://127.0.0.1:8190  # specific GPU
  python tools/gen-brand-assets.py --fast                            # 16-step draft
  python tools/gen-brand-assets.py --dry-run                        # print prompts only

Requires: pip install httpx Pillow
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

# HiDream-I1-Full (the model loaded on this host's ComfyUI instances)
MODEL_FULL = {
    "loader": "hidream",
    "unet": "hidream_i1_full_fp8.safetensors",
    "weight_dtype": "default",
    "clips": [
        "clip_l_hidream.safetensors",
        "clip_g_hidream.safetensors",
        "t5xxl_fp8_e4m3fn_scaled.safetensors",
        "llama_3.1_8b_instruct_fp8_scaled.safetensors",
    ],
    "vae": "ae.safetensors",
    "shift": 3.0,
    "steps": 50,
    "cfg": 5.0,
    "sampler": "uni_pc",
    "scheduler": "normal",
}
MODEL_FAST = {**MODEL_FULL, "steps": 16}

NEGATIVE = (
    "text, words, letters, watermark, signature, ui, buttons, menu, frame, border, "
    "rounded frame, app frame, icon frame, photorealistic, photograph, 3d render, "
    "busy, cluttered, intricate detail, fine detail, multiple objects, realistic skin, "
    "gradient mesh, drop shadow, noise, blurry, low contrast, white background, "
    "light background, jpeg artifacts, nsfw"
)

# Warren brand palette: dark amber #D4841A on soil #0C0703 with parchment #E8D5A8 accents
ASSETS = [
    {
        "name": "icon-512",
        "out": "icon-512.png",
        "w": 512, "h": 512,
        "prompt": (
            "app icon, single centered symbol, bold flat vector, thick clean shapes, high contrast, "
            "amber #D4841A colored rabbit silhouette, stylized rabbit entering a burrow or tunnel, "
            "descending into a dark soil den, warm amber rabbit shape, parchment #E8D5A8 accent glow, "
            "on solid near-black soil #0C0703 background, sticker style, professional UI icon, "
            "readable at small size, generous padding, no text, no words, minimal, flat icon design, "
            "(one single bold focal symbol:1.2), (solid pure black background:1.8), (plain dark backdrop:1.4)"
        ),
    },
    {
        "name": "og-cover",
        "out": "og-cover.png",
        "w": 1200, "h": 630,
        "prompt": (
            "key art, bold graphic illustration, dramatic dark background, rabbit silhouette descending "
            "into a luminous underground warren, glowing amber light emanating from burrow entrance, "
            "rich dark soil texture #0C0703, warm amber glow #D4841A, parchment accents #E8D5A8, "
            "roots and tunnels, cinematic lighting, high contrast, limited palette, wide landscape banner, "
            "atmospheric, poster style, no text, no words, no letters"
        ),
    },
]

NEGATIVE_OG = (
    "text, words, letters, watermark, signature, ui, buttons, menu, frame, border, "
    "busy edges, cluttered, blurry, low contrast, washed out, white background, jpeg artifacts, nsfw"
)


def _seed(name: str) -> int:
    return int(hashlib.sha256(name.encode()).hexdigest(), 16) % (2 ** 32)


def _build_hidream_workflow(prompt: str, negative: str, w: int, h: int, model: dict, seed: int) -> dict:
    c = model["clips"]
    ts = time.time_ns()
    return {
        "1": {"class_type": "UNETLoader",
              "inputs": {"unet_name": model["unet"], "weight_dtype": model.get("weight_dtype", "default")}},
        "2": {"class_type": "QuadrupleCLIPLoader",
              "inputs": {"clip_name1": c[0], "clip_name2": c[1], "clip_name3": c[2], "clip_name4": c[3]}},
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
        "10": {"class_type": "SaveImage",
               "inputs": {"images": ["9", 0], "filename_prefix": f"warren_brand_{ts}"}},
    }


async def run_comfyui(client: httpx.AsyncClient, base_url: str, workflow: dict,
                      poll_interval: float = 5.0, max_seconds: int = 900) -> bytes:
    resp = await client.post(f"{base_url}/prompt", json={"prompt": workflow}, timeout=30.0)
    resp.raise_for_status()
    prompt_id = resp.json()["prompt_id"]
    print(f"  queued prompt_id={prompt_id[:8]}… polling every {poll_interval}s")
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
                    }, timeout=180.0)
                    img.raise_for_status()
                    return img.content
            if data.get("status", {}).get("completed"):
                raise RuntimeError("ComfyUI finished with no image output (cached re-submit?)")
        if i % 6 == 5:
            elapsed = (i + 1) * poll_interval
            print(f"  still waiting… {elapsed:.0f}s elapsed")
    raise RuntimeError(f"ComfyUI timed out after {max_seconds}s")


def postprocess_image(raw_bytes: bytes, out_path: Path, target_w: int, target_h: int) -> None:
    img = Image.open(BytesIO(raw_bytes)).convert("RGBA")
    if (img.width, img.height) != (target_w, target_h):
        img = img.resize((target_w, target_h), Image.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path), "PNG", optimize=True)


async def generate_one(client: httpx.AsyncClient, base_url: str, asset: dict, model: dict, dry_run: bool) -> None:
    name = asset["name"]
    is_og = name == "og-cover"
    neg = NEGATIVE_OG if is_og else NEGATIVE
    seed = _seed(name)
    print(f"\n[{name}]  {asset['w']}×{asset['h']}  seed={seed}  steps={model['steps']}")
    print(f"  prompt: {asset['prompt'][:120]}…")
    if dry_run:
        print("  DRY RUN — skipping generation")
        return
    workflow = _build_hidream_workflow(asset["prompt"], neg, asset["w"], asset["h"], model, seed)
    raw = await run_comfyui(client, base_url, workflow)
    out_path = OUT_DIR / asset["out"]
    postprocess_image(raw, out_path, asset["w"], asset["h"])
    print(f"  saved → {out_path}")


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Warren brand assets via ComfyUI/HiDream")
    parser.add_argument("--endpoint", default="http://127.0.0.1:8190",
                        help="ComfyUI base URL (default: http://127.0.0.1:8190)")
    parser.add_argument("--fast", action="store_true", help="Use 16-step fast mode")
    parser.add_argument("--dry-run", action="store_true", help="Print prompts, skip generation")
    args = parser.parse_args()

    model = MODEL_FAST if args.fast else MODEL_FULL
    base_url = args.endpoint.rstrip("/")

    print(f"Warren brand asset generator")
    print(f"  endpoint : {base_url}")
    print(f"  model    : hidream-{'fast' if args.fast else 'full'}  ({model['steps']} steps)")
    print(f"  output   : {OUT_DIR}")

    if not args.dry_run:
        try:
            async with httpx.AsyncClient() as probe:
                r = await probe.get(f"{base_url}/system_stats", timeout=5.0)
                r.raise_for_status()
            print("  ComfyUI  : reachable")
        except Exception as e:
            sys.exit(f"Cannot reach ComfyUI at {base_url}: {e}\n"
                     "Start a ComfyUI instance first:\n"
                     "  $env:CUDA_VISIBLE_DEVICES='2'; python main.py --port 8190")

    async with httpx.AsyncClient() as client:
        for asset in ASSETS:
            await generate_one(client, base_url, asset, model, args.dry_run)

    if not args.dry_run:
        # icon-192 is a center-crop of icon-512
        src = OUT_DIR / "icon-512.png"
        dst = OUT_DIR / "icon-192.png"
        if src.exists():
            img = Image.open(str(src))
            img = img.resize((192, 192), Image.LANCZOS)
            img.save(str(dst), "PNG", optimize=True)
            print(f"\n[icon-192]  cropped from icon-512  → {dst}")

    print("\nDone.")


if __name__ == "__main__":
    asyncio.run(main())
