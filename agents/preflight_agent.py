from __future__ import annotations

import tools.preflight_check_tool as _pfc
from run_context import RunContext
from tools.preflight_check_tool import PreflightError


class PreflightAgent:
    def run(self, rc: RunContext) -> RunContext:
        try:
            rc.plan["preflight"] = _pfc.preflight_check_tool(["chromadb", "mysql", "anthropic"])
            return rc
        except PreflightError as exc:
            rc.log_error("ERR_015", str(exc), "PreflightAgent")
            raise
