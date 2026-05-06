from __future__ import annotations

import json

from config import MOCK_MODE
from mocks.mock_llm import mock_dfd_generator
from tools.llm_provider_router import llm_provider_router_tool

PLACEHOLDER = {
    "dfd_mermaid": "graph LR\n  User([User])-->System\n  System-->DB[(Database)]",
    "entities": ["User"],
    "processes": ["System"],
    "data_stores": ["DB"],
    "flows": ["User→System"],
}


def _extract_json_object(text: str) -> dict:
    try:
        return json.loads(text)
    except Exception:
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            return json.loads(text[start : end + 1])
        raise


def dfd_generator_tool(requirements, project_type, company_profile, provider=None) -> dict:
    if MOCK_MODE:
        return mock_dfd_generator()

    payload = {
        "system_prompt": "Return ONLY JSON with keys: dfd_mermaid, entities, processes, data_stores, flows.",
        "user_prompt": (
            f"requirements: {requirements}\n"
            f"project_type: {project_type}\n"
            f"company_profile: {company_profile}\n"
        ),
        "max_tokens": 800,
    }
    try:
        response = llm_provider_router_tool(payload, preferred_provider=provider, task_type="dfd")
        return _extract_json_object(response.get("text", ""))
    except Exception:
        return PLACEHOLDER
