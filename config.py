from __future__ import annotations

import os
from typing import Any

from dotenv import load_dotenv

load_dotenv()


def _get_bool(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _get_int(name: str, default: int) -> int:
    value = os.getenv(name)
    if value is None:
        return default
    try:
        return int(value)
    except ValueError:
        return default


def _get_float(name: str, default: float) -> float:
    value = os.getenv(name)
    if value is None:
        return default
    try:
        return float(value)
    except ValueError:
        return default


MOCK_MODE: bool = _get_bool("MOCK_MODE", True)
LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "anthropic")
LLM_FALLBACK_ORDER: list[str] = [
    item.strip() for item in os.getenv("LLM_FALLBACK_ORDER", "openai,groq,gemini,huggingface").split(",") if item.strip()
]

LLM_MODEL_MAP: dict[str, dict[str, str]] = {
    "anthropic": {
        "sow": "claude-sonnet-4-20250514",
        "plan": "claude-haiku-4-5-20251001",
        "dfd": "claude-haiku-4-5-20251001",
        "task_create": "claude-haiku-4-5-20251001",
    },
    "openai": {"sow": "gpt-4o", "plan": "gpt-4o-mini", "dfd": "gpt-4o-mini", "task_create": "gpt-4o-mini"},
    "gemini": {
        "sow": "gemini-1.5-pro",
        "plan": "gemini-1.5-flash",
        "dfd": "gemini-1.5-flash",
        "task_create": "gemini-1.5-flash",
    },
    "groq": {
        "sow": "llama-3.3-70b-versatile",
        "plan": "llama-3.3-70b-versatile",
        "dfd": "llama-3.3-70b-versatile",
        "task_create": "llama-3.3-70b-versatile",
    },
    "huggingface": {
        "sow": "mistralai/Mixtral-8x7B-Instruct-v0.1",
        "plan": "mistralai/Mixtral-8x7B-Instruct-v0.1",
        "dfd": "mistralai/Mixtral-8x7B-Instruct-v0.1",
        "task_create": "mistralai/Mixtral-8x7B-Instruct-v0.1",
    },
}

MAX_RETRIES: int = 3
MATCH_THRESHOLD: float = 0.80
CACHE_HIT_THRESHOLD: float = 0.85
CACHE_PARTIAL_THRESHOLD: float = 0.65
CIRCUIT_BREAKER_FAIL_LIMIT: int = 2
CIRCUIT_BREAKER_WAIT_SEC: int = 30
MAX_FILE_MB: int = 50
MAX_TEXT_CHARS: int = 100000

MYSQL_HOST: str = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT: str = os.getenv("MYSQL_PORT", "3306")
MYSQL_USER: str = os.getenv("MYSQL_USER", "scopeforge")
MYSQL_PASSWORD: str = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE: str = os.getenv("MYSQL_DATABASE", "scopeforge_db")

CHROMA_PATH: str = os.getenv("CHROMA_PATH", "./chroma_db")
ADMIN_API_KEY: str = os.getenv("ADMIN_API_KEY", "change_me_admin")
ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
GOOGLE_API_KEY: str = os.getenv("GOOGLE_API_KEY", "")
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
HUGGINGFACE_API_KEY: str = os.getenv("HUGGINGFACE_API_KEY", "")

TEMPLATES_DIR: str = "./data/templates/"
RUNS_ACTIVE_DIR: str = "./runs/active/"
RUNS_FAILED_DIR: str = "./runs/failed/"
TASKSHEETS_DIR: str = "./runs/tasksheets/"

FALLBACK_PRICING: dict[str, dict[str, Any]] = {
    "web_app": {"rate_per_day": 800, "total_estimate": 40000},
    "mobile_app": {"rate_per_day": 900, "total_estimate": 54000},
    "api": {"rate_per_day": 750, "total_estimate": 30000},
    "data_platform": {"rate_per_day": 1000, "total_estimate": 80000},
    "default": {"rate_per_day": 850, "total_estimate": 42500},
}
