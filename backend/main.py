"""
main.py — Self-Hosted Backend entry point

Security layers, in order of execution:
  1. Cloudflare WAF                     (edge — before this process)
  2. Cloudflare IP allowlist middleware  (verify request came through tunnel)
  3. HMAC auth dependency               (per-request, per-device)
  4. Input validation                   (Pydantic + safe_prompt.py)
  5. Prompt injection defense            (safe_prompt.py)
  6. Per-device rate limits             (rate_limit.py)
  7. Async job queue                    (queue_mgr.py)
  8. Output sanitization                (safe_prompt.sanitize_llm_output)
  9. Audit logging                      (middleware/audit.py)

Run locally (Backend):
  uvicorn main:app --host 127.0.0.1 --port 7001 --workers 1

The Cloudflare Tunnel (cloudflared) forwards public HTTPS → localhost:7001.
Nothing else on the backend host is publicly exposed.
"""

import os
from contextlib import asynccontextmanager

import asyncpg
import structlog
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.base import BaseHTTPMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# .env must load BEFORE the local imports below — auth.py / routes read os.getenv at module load
load_dotenv()

_REQUIRED_ENV = ["BACKEND_MASTER_SECRET", "REGISTRATION_TOKEN", "DATABASE_URL"]
_missing = [v for v in _REQUIRED_ENV if not os.getenv(v)]
if _missing:
    import sys
    print(f"FATAL: Missing required env vars: {', '.join(_missing)}", flush=True)
    sys.exit(1)

from middleware.audit import AuditMiddleware
from queue_mgr import reap_stale_running, start_workers, stop_workers
from routes import audio, image, llm, tasks

structlog.configure(
    processors=[
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.JSONRenderer(),
    ]
)
log = structlog.get_logger()

DATABASE_URL = os.getenv("DATABASE_URL", "")

# ── Cloudflare IP ranges (IPv4) — requests NOT from these are rejected ────────
# Updated list: https://www.cloudflare.com/ips-v4
# The tunnel exits to localhost so this check is belt-and-suspenders.
CLOUDFLARE_IPS = {
    "103.21.244.", "103.22.200.", "103.31.4.", "104.16.", "104.17.",
    "104.18.", "104.19.", "104.20.", "104.21.", "104.22.", "104.24.",
    "104.25.", "104.26.", "104.27.", "104.28.", "108.162.192.", "131.0.72.",
    "141.101.64.", "162.158.", "172.64.", "172.65.", "172.66.", "172.67.",
    "172.68.", "172.69.", "172.70.", "172.71.", "188.114.96.", "188.114.97.",
    "188.114.98.", "188.114.99.", "190.93.240.", "197.234.240.", "198.41.128.",
    "127.",  # localhost (cloudflared tunnel exits here)
}


def _is_cloudflare_ip(ip: str) -> bool:
    if not ip:
        return False
    for prefix in CLOUDFLARE_IPS:
        if ip.startswith(prefix):
            return True
    return False


# ── Database + worker lifecycle ───────────────────────────────────────────────

_pool: asyncpg.Pool = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _pool

    if DATABASE_URL:
        _pool = await asyncpg.create_pool(DATABASE_URL, min_size=2, max_size=10)
        await _ensure_schema(_pool)
        log.info("database_connected")
    else:
        log.warning("no_database_url_set — audit logging disabled")

    await start_workers(count=4)
    app.state.pool = _pool

    yield  # — app is running —

    await stop_workers()
    if _pool:
        await _pool.close()
    log.info("backend_shutdown")


async def _ensure_schema(pool: asyncpg.Pool) -> None:
    await pool.execute("""
        CREATE TABLE IF NOT EXISTS devices (
            device_id   TEXT PRIMARY KEY,
            secret      TEXT NOT NULL,
            created_at  TIMESTAMPTZ DEFAULT NOW(),
            active      BOOLEAN DEFAULT true,
            notes       TEXT
        );
        CREATE TABLE IF NOT EXISTS request_log (
            id          BIGSERIAL PRIMARY KEY,
            ts          TIMESTAMPTZ DEFAULT NOW(),
            device_id   TEXT,
            method      TEXT,
            path        TEXT,
            status_code INT,
            latency_ms  INT,
            tokens_in   INT DEFAULT 0,
            tokens_out  INT DEFAULT 0,
            category    TEXT,
            error       TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_reqlog_device ON request_log(device_id, ts DESC);
    """)


# ── Application ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="Self-Hosted Backend",
    description="Secure bridge between R1 Creations and your self-hosted services",
    version="1.0.0",
    docs_url=None,    # Disable Swagger UI in production
    redoc_url=None,
    lifespan=lifespan,
)

# ── Layer 2b: Cloudflare IP validation ───────────────────────────────────────
# Belt-and-suspenders: even if someone finds the Cloudflare Tunnel URL,
# requests must originate from Cloudflare's network.

@app.middleware("http")
async def cloudflare_ip_check(request: Request, call_next):
    client_ip = request.headers.get("CF-Connecting-IP") or (request.client.host if request.client else "")

    # In development (localhost), bypass this check
    if os.getenv("ENV", "production") != "development":
        # CF-Connecting-IP header is set by Cloudflare with the real client IP
        # The actual TCP connection must come from Cloudflare or localhost (tunnel)
        tcp_ip = request.client.host if request.client else ""
        if not _is_cloudflare_ip(tcp_ip):
            log.warning("non_cloudflare_request", tcp_ip=tcp_ip)
            return JSONResponse({"error": "Forbidden"}, status_code=403)

    return await call_next(request)


# ── Security response headers ─────────────────────────────────────────────────
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# ── Layer 9: Audit logging ────────────────────────────────────────────────────
app.add_middleware(AuditMiddleware)


# ── Health check (no auth — Cloudflare health probe) ─────────────────────────
# Liveness: process is alive (always 200 while process is running)
@app.get("/health/live")
async def health_live():
    return {"status": "ok", "service": "backend"}


# Readiness: returns 503 if DB is unreachable (used by load balancer / Cloudflare)
@app.get("/health")
async def health(request: Request):
    pool = request.app.state.pool if hasattr(request.app.state, "pool") else None

    db_status = "ok"
    if pool:
        try:
            async with pool.acquire() as conn:
                await conn.execute("SELECT 1")
        except Exception:
            db_status = "down"
    else:
        db_status = "unconfigured"

    reaped = reap_stale_running()

    if db_status == "down":
        return JSONResponse(
            {"status": "degraded", "db": db_status, "service": "backend"},
            status_code=503,
        )

    return {
        "status": "ok",
        "service": "backend",
        "db": db_status,
        "stale_reaped": reaped,
    }


# ── Device registration ───────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    registration_token: str
    device_id:          str


@app.post("/api/register")
async def register(body: RegisterRequest, request: Request):
    from auth import register_device, verify_registration_token
    await verify_registration_token(body.registration_token)

    if not body.device_id or len(body.device_id) > 64:
        raise HTTPException(422, "Invalid device_id")

    pool = request.app.state.pool
    if not pool:
        raise HTTPException(503, "Database not available")

    secret = await register_device(pool, body.device_id)
    log.info("device_registered_via_api", device_id=body.device_id)
    return {"device_id": body.device_id, "secret": secret, "status": "registered"}


# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(llm.router)
app.include_router(image.router)
app.include_router(audio.router)
app.include_router(tasks.router)


# ── Global error handler ──────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_error_handler(request: Request, exc: Exception):
    log.error("unhandled_exception", path=request.url.path, error=str(exc))
    # Never leak internal error details to R1 clients
    return JSONResponse({"error": "Internal server error"}, status_code=500)
