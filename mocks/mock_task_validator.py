from __future__ import annotations

from datetime import datetime


def mock_task_validator(phase: str = "post", task_id: str = "TASK-001", force_fail: bool = False) -> dict:
    checks_run = [
        "schema_valid",
        "required_sections_present",
        "quality_threshold_met",
        "dependency_integrity",
        "latency_within_budget",
    ]
    if force_fail:
        return {
            "task_id": task_id,
            "passed": False,
            "phase": phase,
            "checks_run": checks_run,
            "failures": ["Output quality 0.45 below threshold 0.80"],
            "score": 0.45,
            "action": "retry",
            "retry_count": 0,
            "validated_at": datetime.now().isoformat(),
        }

    return {
        "task_id": task_id,
        "passed": True,
        "phase": phase,
        "checks_run": checks_run,
        "failures": [],
        "score": 0.95,
        "action": "proceed",
        "retry_count": 0,
        "validated_at": datetime.now().isoformat(),
    }
