from __future__ import annotations

from mocks.mock_llm import DEMO_SOW_HIGH, DEMO_SOW_LOW, DEMO_SOW_MED


def mock_llm_router(
    prompt_payload=None,
    preferred_provider: str = "mock",
    task_type: str = "sow",
    attempt: int = 1,
) -> dict:
    if task_type == "sow":
        if attempt <= 1:
            text = DEMO_SOW_LOW
        elif attempt == 2:
            text = DEMO_SOW_MED
        else:
            text = DEMO_SOW_HIGH
    else:
        text = f"Mock output for task_type={task_type} attempt={attempt}"

    return {
        "text": text,
        "tokens_used": 750,
        "provider_used": preferred_provider or "mock",
        "model_used": "mock-model",
        "latency_ms": 120,
        "cost_estimate": 0.0,
    }
