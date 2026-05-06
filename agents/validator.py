from __future__ import annotations

from run_context import RunContext
from tools.output_tools import cosine_similarity, keyword_coverage


class ValidatorAgent:
    def run(self, sow_text, req_text, template, rc: RunContext) -> tuple[dict, RunContext]:
        cos = cosine_similarity(req_text, sow_text)
        kw_cov, missing, found, total = keyword_coverage(req_text, sow_text)
        sections = template.get("sections", [])
        missing_sections = [s for s in sections if s.lower() not in sow_text.lower()]
        overall = (cos * 0.6) + (kw_cov * 0.4)
        score_dict = {
            "cosine_similarity": cos,
            "keyword_coverage": kw_cov,
            "keywords_found": found,
            "keywords_total": total,
            "missing_keywords": missing,
            "missing_sections": missing_sections,
            "score": overall,
        }
        rc.plan["score"] = score_dict
        return score_dict, rc
