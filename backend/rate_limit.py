"""
rate_limit.py — Layer 5: Per-device quotas

Token bucket per (device_id, endpoint_category). State is in-memory
for speed; survives restarts acceptably (limits reset on backend restart).
Upgrade to Redis for persistence across restarts if needed.

Categories and their defaults (overridden by .env):
  llm     — 50 req/hour
  image   — 5 req/day
  video   — 2 req/day
  audio   — 10 req/day
  general — 100 req/hour
"""

import os
import time
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Dict, Tuple

import structlog
from fastapi import HTTPException

log = structlog.get_logger()


@dataclass
class Bucket:
    count:    int   = 0
    window_start: float = field(default_factory=time.time)


# (device_id, category) → Bucket
_buckets: Dict[Tuple[str, str], Bucket] = defaultdict(Bucket)


_LIMITS: Dict[str, Tuple[int, int]] = {
    "llm":     (int(os.getenv("RATE_LLM_RPH", "50")),    3600),
    "image":   (int(os.getenv("RATE_IMAGE_RPD", "5")),   86400),
    "video":   (int(os.getenv("RATE_VIDEO_RPD", "2")),   86400),
    "audio":   (int(os.getenv("RATE_AUDIO_RPD", "10")), 86400),
    "general": (int(os.getenv("RATE_GENERAL_RPH", "100")), 3600),
}


def check_rate_limit(device_id: str, category: str) -> None:
    """Raise 429 if device has exceeded its quota. Otherwise increment."""
    limit, window_secs = _LIMITS.get(category, _LIMITS["general"])
    key    = (device_id, category)
    bucket = _buckets[key]
    now    = time.time()

    # Fixed window: allows up to 2× the limit in a burst straddling a window
    # boundary. A sliding window (per-request timestamp deque or Redis ZRANGEBYSCORE)
    # would be more accurate if that matters for this deployment.
    if now - bucket.window_start > window_secs:
        bucket.count        = 0
        bucket.window_start = now

    if bucket.count >= limit:
        reset_in = int(window_secs - (now - bucket.window_start))
        log.warning("rate_limit_exceeded", device_id=device_id, category=category)
        raise HTTPException(
            429,
            f"Rate limit exceeded for {category}. Resets in {reset_in}s.",
            headers={"Retry-After": str(reset_in)},
        )

    bucket.count += 1
