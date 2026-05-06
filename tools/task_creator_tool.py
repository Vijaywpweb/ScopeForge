from __future__ import annotations

import json

from config import MOCK_MODE
from mocks.mock_task_creator import mock_task_creator
from tools.llm_provider_router import llm_provider_router_tool


class TaskCreationError(Exception):
    pass


def _extract_json_array(text: str) -> list:
    text = text.strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, list):
            return parsed
    except Exception:
        pass
    start = text.find("[")
    end = text.rfind("]")
    if start >= 0 and end > start:
        parsed = json.loads(text[start : end + 1])
        if isinstance(parsed, list):
            return parsed
    raise TaskCreationError("ERR_016: Failed to parse task array")


def task_creator_tool(execution_plan, company_profile, requirements_summary, provider=None) -> list:
    if not execution_plan.get("company_steps"):
        raise TaskCreationError("ERR_016")

    if MOCK_MODE:
        return mock_task_creator()

    system_prompt = (
        "Return ONLY JSON array of TaskItems. "
        "Each item must include: task_id (TASK-NNN), title, description, agent, tool_ids, "
        "expected_output {type, quality_threshold}, depends_on, priority, validation_rules, status='pending'."
    )
    user_prompt = (
        f"execution_plan: {execution_plan}\n"
        f"company_profile: {company_profile}\n"
        f"requirements_summary: {requirements_summary}\n"
    )
    payload = {"system_prompt": system_prompt, "user_prompt": user_prompt, "max_tokens": 1200}

    response = llm_provider_router_tool(payload, preferred_provider=provider, task_type="task_create")
    return _extract_json_array(response.get("text", ""))
