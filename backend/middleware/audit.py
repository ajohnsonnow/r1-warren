"""
middleware/audit.py — Layer 9: Audit logging to PostgreSQL

Pool is fetched lazily from request.app.state so this middleware can be
added to the app before the lifespan initializes the pool.
"""

import os
import time

import structlog
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

log = structlog.get_logger()
AUDIT_ENABLED = os.getenv("AUDIT_LOG_TO_DB", "true").lower() == "true"


class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start     = time.monotonic()
        device_id = request.headers.get("X-Device-ID", "anonymous")
        response  = await call_next(request)
        latency   = int((time.monotonic() - start) * 1000)

        log.info(
            "request",
            device_id=device_id,
            method=request.method,
            path=request.url.path,
            status=response.status_code,
            latency_ms=latency,
        )

        if AUDIT_ENABLED:
            pool = getattr(request.app.state, "pool", None)
            if pool:
                try:
                    await pool.execute(
                        """
                        INSERT INTO request_log
                            (device_id, method, path, status_code, latency_ms)
                        VALUES ($1, $2, $3, $4, $5)
                        """,
                        device_id,
                        request.method,
                        request.url.path,
                        response.status_code,
                        latency,
                    )
                except Exception as exc:
                    log.error("audit_write_failed", error=str(exc))

        return response
