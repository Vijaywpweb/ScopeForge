from __future__ import annotations

from run_context import RunContext
from tools.db_tools import get_mysql_connection
from tools.task_validator_tool import task_validator_tool


class TaskValidatorAgent:
    def run_pre(self, task, rc: RunContext) -> dict:
        result = task_validator_tool(task, "pre", {"run_id": rc.run_id, "plan": rc.plan})
        rc.task_log.append({"task_id": task.get("task_id"), "phase": "pre", **result})
        self._try_insert_validation(task.get("task_id"), rc.run_id, result)
        return result

    def run_post(self, task, actual_output, rc: RunContext) -> dict:
        result = task_validator_tool(task, "post", {"run_id": rc.run_id, "plan": rc.plan}, actual_output=actual_output)
        rc.task_log.append({"task_id": task.get("task_id"), "phase": "post", **result})
        self._try_insert_validation(task.get("task_id"), rc.run_id, result)
        return result

    def _try_insert_validation(self, task_id: str, run_id: str, result: dict) -> None:
        try:
            conn = get_mysql_connection()
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO task_validations (id, task_id, run_id, phase, passed, checks_run, failures, score, action, validated_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    f"{run_id}_{task_id}_{result.get('phase')}",
                    task_id,
                    run_id,
                    result.get("phase"),
                    1 if result.get("passed") else 0,
                    str(result.get("checks_run", [])),
                    str(result.get("failures", [])),
                    result.get("score", 0),
                    result.get("action", "retry"),
                    result.get("validated_at"),
                ),
            )
            conn.commit()
            cursor.close()
            conn.close()
        except Exception:
            pass
