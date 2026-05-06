from __future__ import annotations

import os
import time

from fastapi import APIRouter, Header, HTTPException, Query

from config import (
    ADMIN_API_KEY,
    ANTHROPIC_API_KEY,
    GOOGLE_API_KEY,
    GROQ_API_KEY,
    HUGGINGFACE_API_KEY,
    LLM_FALLBACK_ORDER,
    LLM_MODEL_MAP,
    LLM_PROVIDER,
    OPENAI_API_KEY,
)
from tools.llm_provider_router import llm_provider_router_tool

router = APIRouter()
_rc = {}


def _require_admin(x_admin_key: str | None) -> None:
    if x_admin_key != ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Invalid admin key")


def _provider_key(provider: str) -> str:
    return {
        "anthropic": ANTHROPIC_API_KEY,
        "openai": OPENAI_API_KEY,
        "gemini": GOOGLE_API_KEY,
        "groq": GROQ_API_KEY,
        "huggingface": HUGGINGFACE_API_KEY,
    }.get(provider, "")


def _tiny_ping(provider: str) -> tuple[bool, int]:
    key = _provider_key(provider)
    if not key:
        return False, 0
    started = time.time()
    try:
        llm_provider_router_tool(
            {"system_prompt": "Respond briefly.", "user_prompt": "ping", "max_tokens": 16},
            preferred_provider=provider,
            task_type="sow",
        )
        return True, int((time.time() - started) * 1000)
    except Exception:
        return False, int((time.time() - started) * 1000)


@router.get("/providers")
def providers():
    out = []
    for name in ["anthropic", "openai", "gemini", "groq", "huggingface"]:
        key = _provider_key(name)
        available, latency = _tiny_ping(name)
        out.append(
            {
                "name": name,
                "key_configured": bool(key and str(key).strip()),
                "is_available": available,
                "latency_ms": latency,
            }
        )
    return out


@router.get("/models")
def models(provider: str | None = Query(default=None)):
    if provider:
        model_map = LLM_MODEL_MAP.get(provider, {})
        return [{"model_id": model_id, "task_types": [task for task, m in model_map.items() if m == model_id]} for model_id in set(model_map.values())]
    result = {}
    for p, model_map in LLM_MODEL_MAP.items():
        result[p] = [{"model_id": model_id, "task_types": [task for task, m in model_map.items() if m == model_id]} for model_id in set(model_map.values())]
    return result


@router.get("/health")
def health():
    data = {}
    for p in ["anthropic", "openai", "gemini", "groq", "huggingface"]:
        key_configured = bool(_provider_key(p))
        available, latency = _tiny_ping(p) if key_configured else (False, 0)
        data[p] = {"configured": key_configured, "available": available, "latency_ms": latency}
    return data


@router.post("/test")
def test(payload: dict):
    provider = payload.get("provider")
    model = payload.get("model")
    prompt = payload.get("prompt", "hello")
    started = time.time()
    try:
        result = llm_provider_router_tool(
            {"system_prompt": "You are a test assistant.", "user_prompt": prompt, "max_tokens": 120},
            preferred_provider=provider,
            task_type="sow",
        )
        if model:
            result["model_used"] = model
        return {
            "success": True,
            "latency_ms": int((time.time() - started) * 1000),
            "response_preview": str(result.get("text", ""))[:200],
        }
    except Exception as exc:
        return {"success": False, "latency_ms": int((time.time() - started) * 1000), "response_preview": str(exc)[:200]}


@router.put("/admin/llm_config")
def update_llm_config(payload: dict, x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")):
    _require_admin(x_admin_key)
    if "LLM_PROVIDER" in payload:
        _rc["LLM_PROVIDER"] = payload["LLM_PROVIDER"]
        os.environ["LLM_PROVIDER"] = str(payload["LLM_PROVIDER"])
    if "LLM_FALLBACK_ORDER" in payload:
        _rc["LLM_FALLBACK_ORDER"] = payload["LLM_FALLBACK_ORDER"]
        if isinstance(payload["LLM_FALLBACK_ORDER"], list):
            os.environ["LLM_FALLBACK_ORDER"] = ",".join(payload["LLM_FALLBACK_ORDER"])
        else:
            os.environ["LLM_FALLBACK_ORDER"] = str(payload["LLM_FALLBACK_ORDER"])
    return {
        "updated": True,
        "LLM_PROVIDER": _rc.get("LLM_PROVIDER", LLM_PROVIDER),
        "LLM_FALLBACK_ORDER": _rc.get("LLM_FALLBACK_ORDER", LLM_FALLBACK_ORDER),
    }
