from __future__ import annotations

from run_context import RunContext
from tools.plan_builder_tool import plan_builder_tool


class PlannerAgent:
    def run(self, rc: RunContext, input_summary, project_type) -> RunContext:
        execution_plan = plan_builder_tool(input_summary, rc.company_profile, project_type)
        rc.plan["execution_plan"] = execution_plan
        print(f"Plan: {execution_plan.get('plan_name', 'N/A')} | Complexity: {execution_plan.get('complexity', 'N/A')}")
        return rc
