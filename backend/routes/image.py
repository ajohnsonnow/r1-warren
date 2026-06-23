"""
routes/image.py — Image generation via ComfyUI

POST /api/image/generate
  Body: { prompt, negative_prompt?, width?, height?, steps? }
  Returns: { task_id } — poll /api/tasks/{task_id}

Task result when done:
  { image_b64: "<jpeg-base64>", width: 480, height: 480 }

Security:
  - ComfyUI workflow is a SERVER-SIDE TEMPLATE — user cannot supply raw ComfyUI JSON
  - Only approved node types (no custom node RCE risk)
  - Prompt sanitized before workflow injection
"""

import asyncio
import base64
import io
import os
import uuid
from functools import partial
from typing import Annotated, Optional

import httpx
import structlog
from fastapi import APIRouter, Depends
from PIL import Image
from pydantic import BaseModel, Field

from auth import verify_request
from queue_mgr import submit_job
from rate_limit import check_rate_limit
from safe_prompt import validate_user_input

log = structlog.get_logger()
router = APIRouter(prefix="/api/image", tags=["image"])

COMFYUI_URL   = os.getenv("COMFYUI_URL", "http://localhost:8188")
MAX_DIMENSION = 480   # R1 viewport is 240×282 — 480 for 2× retina rendering
JPEG_QUALITY  = 85


def _build_workflow(prompt: str, negative: str, width: int, height: int, steps: int) -> dict:
    return {
        "1": {"class_type": "CheckpointLoaderSimple",
              "inputs": {"ckpt_name": "flux1-dev.safetensors"}},
        "2": {"class_type": "CLIPTextEncode",
              "inputs": {"text": prompt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode",
              "inputs": {"text": negative or "blurry, nsfw, watermark", "clip": ["1", 1]}},
        "4": {"class_type": "EmptyLatentImage",
              "inputs": {"width": width, "height": height, "batch_size": 1}},
        "5": {"class_type": "KSampler",
              "inputs": {
                  "seed":         int(uuid.uuid4()) % 2**32,
                  "steps":        steps,
                  "cfg":          7.0,
                  "sampler_name": "euler",
                  "scheduler":    "normal",
                  "denoise":      1.0,
                  "model":        ["1", 0],
                  "positive":     ["2", 0],
                  "negative":     ["3", 0],
                  "latent_image": ["4", 0],
              }},
        "6": {"class_type": "VAEDecode",
              "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "SaveImage",
              "inputs": {"images": ["6", 0], "filename_prefix": "backend_"}},
    }


async def _run_comfyui(workflow: dict) -> bytes:
    async with httpx.AsyncClient(timeout=300.0) as client:
        resp = await client.post(f"{COMFYUI_URL}/prompt", json={"prompt": workflow})
        resp.raise_for_status()
        prompt_id = resp.json()["prompt_id"]

        for _ in range(180):  # 180 × 2s = 6 minutes max
            await asyncio.sleep(2)
            hist = await client.get(f"{COMFYUI_URL}/history/{prompt_id}")
            if hist.status_code == 200 and hist.json():
                data = hist.json().get(prompt_id, {})
                for node_out in data.get("outputs", {}).values():
                    images = node_out.get("images", [])
                    if images:
                        img_resp = await client.get(
                            f"{COMFYUI_URL}/view",
                            params={"filename": images[0]["filename"], "type": "output"},
                        )
                        img_resp.raise_for_status()
                        return img_resp.content

    raise RuntimeError("ComfyUI generation timed out after 6 minutes")


def _to_jpeg_b64(png_bytes: bytes) -> str:
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    img.thumbnail((MAX_DIMENSION, MAX_DIMENSION), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=JPEG_QUALITY, optimize=True)
    return base64.b64encode(buf.getvalue()).decode()


async def _to_jpeg_b64_async(png_bytes: bytes) -> str:
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(None, partial(_to_jpeg_b64, png_bytes))


class ImageRequest(BaseModel):
    prompt:          str           = Field(..., max_length=500)
    negative_prompt: Optional[str] = Field(None, max_length=200)
    width:           int           = Field(512, ge=64, le=1024, multiple_of=64)
    height:          int           = Field(512, ge=64, le=1024, multiple_of=64)
    steps:           int           = Field(20, ge=5, le=50)


@router.post("/generate")
async def generate_image(
    body: ImageRequest,
    device_id: Annotated[str, Depends(verify_request)],
):
    check_rate_limit(device_id, "image")

    safe_prompt = validate_user_input(body.prompt, "prompt")
    safe_neg    = validate_user_input(body.negative_prompt or "", "negative_prompt")
    workflow    = _build_workflow(safe_prompt, safe_neg, body.width, body.height, body.steps)

    async def handler():
        png = await _run_comfyui(workflow)
        return {
            "image_b64": await _to_jpeg_b64_async(png),
            "width":     MAX_DIMENSION,
            "height":    MAX_DIMENSION,
        }

    task_id = await submit_job(device_id, "image", handler)
    return {"task_id": task_id, "status": "pending"}
