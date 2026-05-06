from __future__ import annotations

from datetime import datetime

from config import MOCK_MODE
from mocks.mock_task_validator import mock_task_validator


class TaskValidationError(Exception):
    pass


def task_validator_tool(task, phase, context, actual_output=None) -> dict:
    if MOCK_MODE:
        return mock_task_validator(phase, task.get("task_id", "TASK-001"))

    if phase not in {"pre", "post"}:
        raise TaskValidationError("Invalid phase")

    if phase == "pre":
        checks = [
            "input_schema_valid",
            "dependencies_met",
            "agent_available",
            "context_sufficient",
            "no_blocking_errors",
        ]
    else:
        checks = [
            "output_not_empty",
            "schema_valid",
            "quality_threshold_met",
            "no_error_codes",
            "type_check",
        ]

    score = 1.0
    failures: list[str] = []

    for check in checks:
        failed = False
        if check == "output_not_empty" and (actual_output is None or actual_output == ""):
            failed = True
        if check == "context_sufficient" and (context is None or context == {}):
            failed = True
        if check == "input_schema_valid" and not isinstance(task, dict):
            failed = True
        if check == "dependencies_met" and isinstance(task, dict) and not isinstance(task.get("depends_on", []), list):
            failed = True
        if check == "agent_available" and isinstance(task, dict) and not task.get("agent"):
            failed = True
        if check == "schema_valid" and actual_output is not None and not isinstance(actual_output, (dict, list, str)):
            failed = True
        if check == "quality_threshold_met":
            threshold = 0.8
            if isinstance(task, dict):
                threshold = (
                    task.get("expected_output", {}).get("quality_threshold", 0.8)
                    if isinstance(task.get("expected_output", {}), dict)
                    else 0.8
                )
            quality_score = 1.0 if actual_output is not None else 0.0
            if quality_score < threshold:
                failed = True
        if check == "no_blocking_errors" and isinstance(context, dict) and context.get("blocking_error"):
            failed = True
        if check == "no_error_codes" and isinstance(actual_output, dict) and actual_output.get("error_code"):
            failed = True
        if check == "type_check" and isinstance(task, dict):
            expected_type = task.get("expected_output", {}).get("type")
            if expected_type == "json" and actual_output is not None and not isinstance(actual_output, dict):
                failed = True

        if failed:
            score -= 0.2
            failures.append(f"{check} failed")

    score = max(score, 0.0)
    passed = len(failures) == 0
    action = "proceed" if passed else ("abort" if score <= 0.4 else "retry")
    return {
        "passed": passed,
        "phase": phase,
        "checks_run": checks,
        "failures": failures,
        "score": score,
        "action": action,
        "retry_count": 0,
        "validated_at": datetime.now().isoformat(),
    }
