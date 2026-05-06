from __future__ import annotations

from config import MOCK_MODE
from mocks.mock_llm import mock_llm_generate
from tools.llm_provider_router import llm_provider_router_tool


def llm_generate_tool(system_prompt, user_prompt, model=None, max_tokens=1800, provider=None) -> dict:
    _ = model
    if MOCK_MODE:
        return mock_llm_generate()
    return llm_provider_router_tool(
        {"system_prompt": system_prompt, "user_prompt": user_prompt, "max_tokens": max_tokens},
        preferred_provider=provider,
        task_type="sow",
    )
