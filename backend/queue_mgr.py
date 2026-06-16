"""
queue_mgr.py — Async job queue for long-running Backend tasks

R1 apps are async-polling: they submit a job, get a task_id,
then poll /api/tasks/{task_id} until done.

This module manages that lifecycle:
  - submit_job()    → enqueues + returns task_id
  - get_job()       → returns current job state (pending/running/done/error)
  - worker loop     → runs concurrently, dispatches jobs to Backend services

Max queue depth per QUEUE_MAX_DEPTH env var.
Old completed jobs are pruned after 1 hour (they'd be in PostgreSQL at that point).
"""

import asyncio
import os
import time
import uuid
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Coroutine, Dict, Optional

import structlog

log = structlog.get_logger()

QUEUE_MAX_DEPTH  = int(os.getenv("QUEUE_MAX_DEPTH", "20"))
RESULT_TTL_SECS  = 3600   # keep completed jobs in memory for 1 hour


class JobStatus(str, Enum):
    PENDING  = "pending"
    RUNNING  = "running"
    DONE     = "done"
    ERROR    = "error"


@dataclass
class Job:
    task_id:    str
    device_id:  str
    category:   str
    handler:    Callable[[], Coroutine]
    status:     JobStatus  = JobStatus.PENDING
    result:     Any        = None
    error:      str        = ""
    queued_at:  float      = field(default_factory=time.time)
    started_at: float      = 0.0
    done_at:    float      = 0.0
    progress:   int        = 0   # 0-100


_jobs: Dict[str, Job] = {}
_queue: asyncio.Queue = asyncio.Queue(maxsize=QUEUE_MAX_DEPTH)


async def submit_job(device_id: str, category: str, handler: Callable) -> str:
    """Enqueue a job. Returns task_id. Raises 503 if queue is full."""
    if _queue.full():
        log.warning("queue_full", device_id=device_id, category=category)
        raise RuntimeError(f"Job queue full ({QUEUE_MAX_DEPTH} max). Try again in a moment.")

    task_id = str(uuid.uuid4())
    job = Job(task_id=task_id, device_id=device_id, category=category, handler=handler)
    _jobs[task_id] = job

    await _queue.put(task_id)
    log.info("job_queued", task_id=task_id, device_id=device_id, category=category,
             queue_depth=_queue.qsize())
    return task_id


def get_job(task_id: str) -> Optional[Job]:
    return _jobs.get(task_id)


async def _worker(worker_id: int) -> None:
    log.info("worker_started", worker_id=worker_id)
    while True:
        try:
            task_id = await _queue.get()
            job = _jobs.get(task_id)
            if not job:
                _queue.task_done()
                continue

            job.status     = JobStatus.RUNNING
            job.started_at = time.time()
            log.info("job_started", task_id=task_id, worker=worker_id,
                     category=job.category, device_id=job.device_id)

            try:
                result    = await job.handler()
                job.result = result
                job.status = JobStatus.DONE
            except Exception as exc:
                job.error  = str(exc)
                job.status = JobStatus.ERROR
                log.error("job_failed", task_id=task_id, error=str(exc))

            job.done_at = time.time()
            elapsed = round(job.done_at - job.started_at, 2)
            log.info("job_done", task_id=task_id, status=job.status, elapsed_s=elapsed)

        except asyncio.CancelledError:
            break
        except Exception as exc:
            log.error("worker_error", worker_id=worker_id, error=str(exc))
        finally:
            _queue.task_done()


async def _pruner() -> None:
    """Remove old completed jobs from memory every 10 minutes."""
    while True:
        await asyncio.sleep(600)
        cutoff = time.time() - RESULT_TTL_SECS
        stale  = [tid for tid, j in _jobs.items()
                  if j.status in (JobStatus.DONE, JobStatus.ERROR) and j.done_at < cutoff]
        for tid in stale:
            del _jobs[tid]
        if stale:
            log.info("pruned_stale_jobs", count=len(stale))


# Called once from main.py lifespan
_worker_tasks = []

async def start_workers(count: int = 4) -> None:
    for i in range(count):
        t = asyncio.create_task(_worker(i))
        _worker_tasks.append(t)
    asyncio.create_task(_pruner())
    log.info("queue_workers_started", count=count)


async def stop_workers() -> None:
    for t in _worker_tasks:
        t.cancel()
    await asyncio.gather(*_worker_tasks, return_exceptions=True)
    log.info("queue_workers_stopped")
