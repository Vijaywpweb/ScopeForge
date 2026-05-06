from __future__ import annotations

from run_context import RunContext
from tools.preflight_check_tool import PreflightError, preflight_check_tool


class PreflightAgent:
    def run(self, rc: RunContext) -> RunContext:
        try:
            rc.plan["preflight"] = preflight_check_tool(["chromadb", "mysql", "anthropic"])
            return rc
        except PreflightError as exc:
            rc.log_error("ERR_015", str(exc), "PreflightAgent")
            raise
