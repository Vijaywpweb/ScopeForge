from __future__ import annotations

import json

from config import MOCK_MODE
from mocks.mock_planner import mock_plan_builder
from tools.llm_provider_router import llm_provider_router_tool


class PlannerError(Exception):
    pass


def _extract_json_object(text: str) -> dict:
    text = text.strip()
    try:
        return json.loads(text)
    except Exception:
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            return json.loads(text[start : end + 1])
        raise


def plan_builder_tool(
    input_summary,
    company_profile,
    project_type,
    file_type: str = "unknown",
    provider=None,
) -> dict:
    if MOCK_MODE:
        return mock_plan_builder()

    system_prompt = (
        "Return ONLY JSON with keys: "
        "plan_name, complexity, agents_needed, token_budget, retry_strategy, deadline_flag, "
        "company_steps, estimated_duration_min."
    )
    user_prompt = (
        f"Build an execution plan.\n"
        f"project_type: {project_type}\n"
        f"file_type: {file_type}\n"
        f"input_summary: {input_summary}\n"
        f"company_profile: {company_profile}\n"
    )
    payload = {"system_prompt": system_prompt, "user_prompt": user_prompt, "max_tokens": 600}

    try:
        response = llm_provider_router_tool(payload, preferred_provider=provider, task_type="plan")
        return _extract_json_object(response.get("text", ""))
    except Exception as exc:
        raise PlannerError("Failed to build execution plan JSON") from exc
