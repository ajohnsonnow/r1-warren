"""
auth.py — Layer 2: HMAC per-request authentication + device registry

Every R1 Creation signs its requests:
  X-Device-ID:  <device_uuid>
  X-Timestamp:  <unix_seconds_int>
  X-Signature:  HMAC-SHA256(per_device_secret, f"{ts}:{METHOD}:{path}:{sha256(body)}")

Bootstrap: POST /api/register { registration_token, device_id }
  → backend issues per-device secret → R1 stores in creationStorage.secure
"""

import hashlib
import hmac as _hmac
import os
import secrets
import time
from typing import Optional

import asyncpg
import structlog
from fastapi import Header, HTTPException, Request

log = structlog.get_logger()

REGISTRATION_TOKEN = os.getenv("REGISTRATION_TOKEN", "")
TIMESTAMP_TOL      = int(os.getenv("HMAC_TIMESTAMP_TOLERANCE_SECONDS", "300"))


# ── Device registry ────────────────────────────────────────────────────────────

async def get_device_secret(pool: asyncpg.Pool, device_id: str) -> Optional[str]:
    row = await pool.fetchrow(
        "SELECT secret FROM devices WHERE device_id = $1 AND active = true",
        device_id,
    )
    return row["secret"] if row else None


async def register_device(pool: asyncpg.Pool, device_id: str) -> str:
    secret = secrets.token_hex(32)
    await pool.execute(
        """
        INSERT INTO devices (device_id, secret, created_at, active)
        VALUES ($1, $2, NOW(), true)
        ON CONFLICT (device_id) DO UPDATE SET secret = $2, active = true
        """,
        device_id,
        secret,
    )
    log.info("device_registered", device_id=device_id)
    return secret


# ── HMAC ───────────────────────────────────────────────────────────────────────

def _compute_sig(secret: str, ts: str, method: str, path: str, body: bytes) -> str:
    body_hash = hashlib.sha256(body).hexdigest()
    message   = f"{ts}:{method.upper()}:{path}:{body_hash}"
    return _hmac.new(secret.encode(), message.encode(), hashlib.sha256).hexdigest()


# FastAPI dependency — resolves to device_id string on success, raises 401/503 on failure
async def verify_request(
    request: Request,
    x_device_id: str = Header(..., alias="X-Device-ID"),
    x_timestamp:  str = Header(..., alias="X-Timestamp"),
    x_signature:  str = Header(..., alias="X-Signature"),
) -> str:
    # Pool is set in app.state by lifespan — safe to access here
    pool: Optional[asyncpg.Pool] = getattr(request.app.state, "pool", None)
    if pool is None:
        raise HTTPException(503, "Database not available")

    # Replay window
    try:
        ts_int = int(x_timestamp)
    except ValueError:
        raise HTTPException(401, "Invalid X-Timestamp")
    if abs(time.time() - ts_int) > TIMESTAMP_TOL:
        raise HTTPException(401, "Timestamp expired — possible replay attack")

    # Device lookup
    secret = await get_device_secret(pool, x_device_id)
    if not secret:
        raise HTTPException(401, "Unknown device — POST /api/register first")

    # Signature check (constant-time)
    body     = await request.body()
    expected = _compute_sig(secret, x_timestamp, request.method, request.url.path, body)
    if not _hmac.compare_digest(x_signature, expected):
        log.warning("hmac_mismatch", device_id=x_device_id, path=request.url.path)
        raise HTTPException(401, "Invalid signature")

    return x_device_id


async def verify_registration_token(token: str) -> None:
    if not REGISTRATION_TOKEN:
        raise HTTPException(500, "Registration token not configured on server")
    if not _hmac.compare_digest(token, REGISTRATION_TOKEN):
        raise HTTPException(403, "Invalid registration token")
