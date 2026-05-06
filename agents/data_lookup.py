from __future__ import annotations

from run_context import RunContext
from tools.db_tools import pricing_tool, sql_query_tool


class DataLookupAgent:
    def run(self, client_name, project_type, rc: RunContext) -> tuple[dict, RunContext]:
        clients = sql_query_tool("SELECT * FROM clients WHERE name=%s LIMIT 1", (client_name,))
        client_tier = clients[0].get("tier", "standard") if clients else "standard"
        pricing = pricing_tool(project_type, client_tier, services=[])
        data = {"client": clients[0] if clients else {}, "pricing": pricing}
        rc.plan["db_data"] = data
        return data, rc
