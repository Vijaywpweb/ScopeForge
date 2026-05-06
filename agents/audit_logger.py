from __future__ import annotations

from run_context import RunContext
from tools.chroma_tools import chroma_write_tool, embedding_model
from tools.db_tools import audit_db_tool


class AuditLoggerAgent:
    def run(self, sow_text, rc: RunContext, score_dict, client_name) -> RunContext:
        audit_db_tool(
            sow_id=f"{rc.run_id}_sow",
            client=client_name,
            project_type=rc.plan.get("project_type", "default"),
            score=score_dict.get("score", 0.0),
            attempts=len(rc.plan.get("drafts", [])) or 1,
            cache_hit_type=rc.cache_result.get("hit_type", "miss"),
            run_id=rc.run_id,
        )

        emb = embedding_model([sow_text])[0]
        chroma_write_tool(
            "sow_versions",
            [sow_text],
            [emb],
            [f"{rc.run_id}_sow"],
            [{"run_id": rc.run_id, "client_name": client_name}],
        )
        rc.save(f"./runs/active/{rc.run_id}.json")
        return rc
