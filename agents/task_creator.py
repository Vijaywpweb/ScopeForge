from __future__ import annotations

from run_context import RunContext
from tools.db_tools import get_mysql_connection
from tools.task_creator_tool import task_creator_tool
from tools.tasksheet_writer_tool import tasksheet_writer_tool


class TaskCreatorAgent:
    def run(self, rc: RunContext, requirements_summary) -> RunContext:
        req_summary = str(requirements_summary)[:500]
        tasks = task_creator_tool(rc.plan["execution_plan"], rc.company_profile, req_summary)
        rc.task_list = tasks

        try:
            conn = get_mysql_connection()
            cursor = conn.cursor()
            for task in tasks:
                try:
                    cursor.execute(
                        """
                        INSERT INTO tasks (task_id, run_id, title, description, agent, tool_ids, expected_output_schema, depends_on, priority, status)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            task.get("task_id"),
                            rc.run_id,
                            task.get("title"),
                            task.get("description"),
                            task.get("agent"),
                            str(task.get("tool_ids", [])),
                            str(task.get("expected_output", {})),
                            str(task.get("depends_on", [])),
                            task.get("priority", 1),
                            task.get("status", "pending"),
                        ),
                    )
                except Exception:
                    pass
            conn.commit()
            cursor.close()
            conn.close()
        except Exception:
            pass

        rc.plan["tasksheet_path"] = tasksheet_writer_tool(rc.run_id, tasks)
        return rc
