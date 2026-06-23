"""
routes/llm.py — LLM endpoint (Layer 3 + 4 in full effect)

POST /api/llm/complete
  Body: { prompt, system_context?, model?, max_tokens? }
  Returns: { task_id } (async) or { result } (sync for short prompts)

POST /api/llm/sync  (≤ 500 tokens only — blocks until done)

Security enforced here:
  - validate_user_input() on all user-supplied text
  - wrap_user_content() before any LLM call
  - build_safe_system_prompt() for the system turn
  - sanitize_llm_output() before returning to R1
  - Tool allowlist: only llm-category tools permitted
"""

import os
from typing import Optional

import httpx
import structlog
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from auth import verify_request
from queue_mgr import submit_job
from rate_limit import check_rate_limit
from safe_prompt import (
    build_safe_system_prompt,
    sanitize_error_message,
    sanitize_llm_output,
    validate_prompt_length,
    validate_user_input,
    wrap_user_content,
)

log = structlog.get_logger()
router = APIRouter(prefix="/api/llm", tags=["llm"])

VLLM_URL        = os.getenv("VLLM_PROGRAMMER_URL", "http://localhost:8001/v1")
DEFAULT_MODEL   = os.getenv("DEFAULT_LLM_MODEL", "qwen3:14b")  # used when a client omits the model or sends "default"
SYNC_MAX_T      = 500    # max tokens for sync endpoint
DEFAULT_MAX_T   = 2048   # default cap when client omits max_tokens (SEV-47)
HARD_MAX_T      = 4096   # absolute ceiling — deny-by-default for cost control (SEV-47)


class LLMRequest(BaseModel):
    prompt:         str              = Field(..., max_length=2000)
    system_context: Optional[str]   = Field(None, max_length=500)
    model:          str              = "default"
    max_tokens:     int              = Field(DEFAULT_MAX_T, ge=1, le=HARD_MAX_T)
    temperature:    float            = Field(0.7, ge=0.0, le=1.0)


async def _call_vllm(
    prompt: str,
    system_prompt: str,
    model: str,
    max_tokens: int,
    temperature: float,
) -> dict:
    """Return dict with keys: content (str), truncated (bool)."""
    if not model or model == "default":
        model = DEFAULT_MODEL
    capped_tokens = min(max_tokens, HARD_MAX_T)  # SEV-47: enforce hard ceiling
    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            f"{VLLM_URL}/chat/completions",
            json={
                "model":       model,
                "messages":    [
                    {"role": "system",  "content": system_prompt},
                    {"role": "user",    "content": prompt},
                ],
                "max_tokens":  capped_tokens,
                "temperature": temperature,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        choice        = data["choices"][0]
        finish_reason = choice.get("finish_reason")
        truncated     = finish_reason == "length"
        if truncated:
            log.warning(
                "llm_output_truncated",
                model=model,
                max_tokens=capped_tokens,
                finish_reason=finish_reason,
            )
        return {"content": choice["message"]["content"], "truncated": truncated}


@router.post("/complete")
async def llm_complete(body: LLMRequest, device_id: str = Depends(verify_request)):
    check_rate_limit(device_id, "llm")

    safe_prompt = validate_user_input(body.prompt, "prompt")
    validate_prompt_length(safe_prompt)

    task_context = validate_user_input(body.system_context or "", "system_context")

    system_prompt = build_safe_system_prompt(
        "Answer the user's question clearly and helpfully.",
        extra_constraints=task_context,
    )
    wrapped = wrap_user_content(safe_prompt)

    async def handler():
        try:
            result = await _call_vllm(wrapped, system_prompt, body.model, body.max_tokens, body.temperature)
        except httpx.HTTPError as exc:
            safe_err = sanitize_error_message(str(exc))  # SEV-23: strip internal URLs
            log.error("vllm_error", device_id=device_id, error=safe_err)
            raise HTTPException(503, "LLM service temporarily unavailable")
        response = {"result": sanitize_llm_output(result["content"])}
        if result["truncated"]:
            response["truncated"] = True  # SEV-27: surface truncation indicator
        return response

    task_id = await submit_job(device_id, "llm", handler)
    return {"task_id": task_id, "status": "pending"}


@router.post("/sync")
async def llm_sync(body: LLMRequest, device_id: str = Depends(verify_request)):
    """Synchronous LLM — blocks until response. Limited to 500 tokens."""
    if body.max_tokens > SYNC_MAX_T:
        raise HTTPException(422, f"Sync endpoint limited to {SYNC_MAX_T} tokens. Use /complete for longer.")

    check_rate_limit(device_id, "llm")

    safe_prompt = validate_user_input(body.prompt, "prompt")
    validate_prompt_length(safe_prompt)

    system_prompt = build_safe_system_prompt("Answer the user's question clearly and helpfully.")
    wrapped = wrap_user_content(safe_prompt)

    try:
        result = await _call_vllm(wrapped, system_prompt, body.model, body.max_tokens, body.temperature)
    except httpx.HTTPError as exc:
        safe_err = sanitize_error_message(str(exc))  # SEV-23: strip internal URLs
        log.error("vllm_error", device_id=device_id, error=safe_err)
        raise HTTPException(503, "LLM service temporarily unavailable")
    response = {"result": sanitize_llm_output(result["content"])}
    if result["truncated"]:
        response["truncated"] = True  # SEV-27: surface truncation indicator
    return response
