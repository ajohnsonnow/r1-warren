"""
routes/audio.py — Audio generation (TTS + music)

POST /api/audio/speech
  Body: { text, voice?, speed? }
  Returns: { task_id }
  Task result: { audio_b64, format: "wav", duration_s }

POST /api/audio/music
  Body: { prompt, duration_s?, bpm? }
  Returns: { task_id }
  Task result: { audio_b64, format: "wav", duration_s }

Service URLs (configure in .env):
  CHATTERBOX_URL  — Chatterbox TTS  (default: http://localhost:8010)
  ACESTEP_URL     — ACE-Step music   (default: http://localhost:8011)
"""

import base64
import os
import struct
from typing import Annotated, Optional

import httpx
import structlog
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from auth import verify_request
from queue_mgr import submit_job
from rate_limit import check_rate_limit
from safe_prompt import validate_user_input

log = structlog.get_logger()
router = APIRouter(prefix="/api/audio", tags=["audio"])

CHATTERBOX_URL = os.getenv("CHATTERBOX_URL", "http://localhost:8010")
ACESTEP_URL    = os.getenv("ACESTEP_URL",    "http://localhost:8011")


# ── WAV helpers ───────────────────────────────────────────────────────────────

def _wav_duration(wav_bytes: bytes) -> float:
    try:
        sample_rate = struct.unpack_from("<I", wav_bytes, 24)[0]
        channels    = struct.unpack_from("<H", wav_bytes, 22)[0]
        bits        = struct.unpack_from("<H", wav_bytes, 34)[0]
        data_size   = struct.unpack_from("<I", wav_bytes, 40)[0]
        return round(data_size / (sample_rate * channels * (bits // 8)), 2)
    except Exception:
        return 0.0


def _b64_wav(wav_bytes: bytes) -> tuple[str, float]:
    return base64.b64encode(wav_bytes).decode(), _wav_duration(wav_bytes)


# ── Service calls ─────────────────────────────────────────────────────────────

async def _call_chatterbox(text: str, voice: str, speed: float) -> bytes:
    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            f"{CHATTERBOX_URL}/synthesize",
            json={"text": text, "voice": voice, "speed": speed},
        )
        resp.raise_for_status()
        return resp.content


async def _call_acestep(prompt: str, duration_s: int, bpm: Optional[int]) -> bytes:
    payload: dict = {"prompt": prompt, "duration": duration_s}
    if bpm:
        payload["bpm"] = bpm
    async with httpx.AsyncClient(timeout=300.0) as client:
        resp = await client.post(f"{ACESTEP_URL}/generate", json=payload)
        resp.raise_for_status()
        return resp.content


# ── Request models ────────────────────────────────────────────────────────────

class SpeechRequest(BaseModel):
    text:  str   = Field(..., max_length=500)
    voice: str   = Field("default", max_length=50)
    speed: float = Field(1.0, ge=0.5, le=2.0)


class MusicRequest(BaseModel):
    prompt:     str           = Field(..., max_length=300)
    duration_s: int           = Field(30, ge=5, le=120)
    bpm:        Optional[int] = Field(None, ge=60, le=200)


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.post("/speech")
async def synthesize_speech(
    body: SpeechRequest,
    device_id: Annotated[str, Depends(verify_request)],
):
    check_rate_limit(device_id, "audio")

    safe_text  = validate_user_input(body.text,  "text")
    safe_voice = validate_user_input(body.voice, "voice")

    async def handler():
        wav = await _call_chatterbox(safe_text, safe_voice, body.speed)
        b64, duration = _b64_wav(wav)
        return {"audio_b64": b64, "format": "wav", "duration_s": duration}

    task_id = await submit_job(device_id, "audio", handler)
    return {"task_id": task_id, "status": "pending"}


@router.post("/music")
async def generate_music(
    body: MusicRequest,
    device_id: Annotated[str, Depends(verify_request)],
):
    check_rate_limit(device_id, "audio")

    safe_prompt = validate_user_input(body.prompt, "prompt")

    async def handler():
        wav = await _call_acestep(safe_prompt, body.duration_s, body.bpm)
        b64, duration = _b64_wav(wav)
        return {"audio_b64": b64, "format": "wav", "duration_s": duration}

    task_id = await submit_job(device_id, "audio", handler)
    return {"task_id": task_id, "status": "pending"}
