"""
routes/tasks.py — Job status polling

GET /api/tasks/{task_id}
  Auth: X-Device-ID + X-Timestamp + X-Signature (same HMAC as all routes)
  Body: empty (GET)  — client signs with sha256("") as body hash

Ownership check: devices can only poll their own tasks.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse

from auth import verify_request
from queue_mgr import JobStatus, get_job

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

_404 = {404: {"description": "Task not found, expired, or belongs to a different device"}}


@router.get("/{task_id}", responses=_404)
async def poll_task(
    task_id: str,
    device_id: Annotated[str, Depends(verify_request)],
):
    job = get_job(task_id)

    # Same 404 for missing AND wrong owner — prevents task-id enumeration
    if not job or job.device_id != device_id:
        raise HTTPException(404, "Task not found or expired")

    payload = {
        "task_id":  task_id,
        "status":   job.status,
        "progress": job.progress,
        "queued_at": job.queued_at,
    }

    if job.status == JobStatus.DONE:
        payload["result"]    = job.result
        payload["elapsed_s"] = round(job.done_at - job.started_at, 2)
    elif job.status == JobStatus.ERROR:
        payload["error"] = job.error
    elif job.status == JobStatus.RUNNING:
        payload["started_at"] = job.started_at

    return payload
