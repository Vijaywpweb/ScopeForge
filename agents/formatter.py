from __future__ import annotations

from run_context import RunContext
from tools.output_tools import xlsx_builder


class FormatterAgent:
    def run(self, sow_text, rc: RunContext, score_dict, req_text) -> tuple[str, RunContext]:
        file_path = xlsx_builder(
            requirement=req_text,
            attempts_data=rc.plan.get("drafts", []),
            final_sow=sow_text,
            score=score_dict.get("score", 0.0),
            kw_cov=score_dict.get("keyword_coverage", 0.0),
            missing=score_dict.get("missing_sections", []),
            task_log=rc.task_log,
            dfd_mermaid=rc.plan.get("dfd", {}).get("dfd_mermaid", ""),
            run_id=rc.run_id,
        )
        rc.plan["output_file"] = file_path
        return file_path, rc
