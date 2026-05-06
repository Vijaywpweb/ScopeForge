from __future__ import annotations

import time
from typing import Callable

from config import (
    CIRCUIT_BREAKER_FAIL_LIMIT,
    CIRCUIT_BREAKER_WAIT_SEC,
    LLM_FALLBACK_ORDER,
    LLM_MODEL_MAP,
    LLM_PROVIDER,
    MOCK_MODE,
)
from mocks.mock_llm_router import mock_llm_router
from tools.providers.anthropic_provider import AnthropicProvider
from tools.providers.gemini_provider import GeminiProvider
from tools.providers.groq_provider import GroqProvider
from tools.providers.huggingface_provider import HuggingFaceProvider
from tools.providers.openai_provider import OpenAIProvider


class CircuitOpenError(Exception):
    pass


class LLMError(Exception):
    pass


class CircuitBreaker:
    def __init__(self, fail_limit: int = 2, wait_sec: int = 30) -> None:
        self.fail_limit = fail_limit
        self.wait_sec = wait_sec
        self.fail_count = 0
        self.last_fail_time = 0.0
        self.is_open = False

    def call(self, fn: Callable, *args, **kwargs):
        now = time.time()
        elapsed = now - self.last_fail_time
        if self.is_open and elapsed < self.wait_sec:
            raise CircuitOpenError("Circuit breaker is open")
        if self.is_open and elapsed >= self.wait_sec:
            self.is_open = False
            self.fail_count = 0

        try:
            result = fn(*args, **kwargs)
            self.fail_count = 0
            return result
        except Exception:
            self.fail_count += 1
            self.last_fail_time = time.time()
            if self.fail_count >= self.fail_limit:
                self.is_open = True
            raise


circuit_breakers = {
    provider: CircuitBreaker(fail_limit=CIRCUIT_BREAKER_FAIL_LIMIT, wait_sec=CIRCUIT_BREAKER_WAIT_SEC)
    for provider in ["anthropic", "openai", "gemini", "groq", "huggingface"]
}


def llm_provider_router_tool(prompt_payload: dict, preferred_provider: str = None, task_type: str = "sow") -> dict:
    if MOCK_MODE:
        return mock_llm_router(prompt_payload, preferred_provider, task_type)

    primary = preferred_provider or LLM_PROVIDER
    provider_order = [primary] + [p for p in LLM_FALLBACK_ORDER if p != primary]
    provider_order = [p for p in provider_order if p in LLM_MODEL_MAP]

    provider_map = {
        "anthropic": AnthropicProvider(),
        "openai": OpenAIProvider(),
        "gemini": GeminiProvider(),
        "groq": GroqProvider(),
        "huggingface": HuggingFaceProvider(),
    }

    for provider in provider_order:
        if provider not in provider_map:
            continue
        if task_type not in LLM_MODEL_MAP.get(provider, {}):
            continue

        model = LLM_MODEL_MAP[provider][task_type]
        try:
            result = circuit_breakers[provider].call(
                provider_map[provider].call,
                prompt_payload["system_prompt"],
                prompt_payload["user_prompt"],
                model,
                prompt_payload.get("max_tokens", 1800),
            )
            return result
        except Exception:
            continue

    raise LLMError("ERR_009: All LLM providers exhausted")
