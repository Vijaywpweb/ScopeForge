from __future__ import annotations

from run_context import RunContext
from tools.dfd_generator_tool import dfd_generator_tool
from tools.llm_provider_router import llm_provider_router_tool


class SOWDrafterAgent:
    def run(self, req_text, rc: RunContext, template, db_data, kb_docs, attempt=1, feedback="") -> tuple[str, RunContext]:
        if rc.cache_result.get("hit_type") == "full" and rc.cache_result.get("cached_sow"):
            return rc.cache_result["cached_sow"], rc

        system_prompt = (
            "Generate a professional SOW using template sections. "
            f"Template: {template}\nCompany Profile: {rc.company_profile}\nDB Data: {db_data}\n"
        )
        user_prompt = (
            f"Requirements:\n{req_text}\n\n"
            f"KB Context:\n{kb_docs}\n\n"
            f"Feedback:\n{feedback}\n\nAttempt: {attempt}"
        )
        result = llm_provider_router_tool(
            {"system_prompt": system_prompt, "user_prompt": user_prompt, "max_tokens": 1800},
            task_type="sow",
        )
        sow_text = result.get("text", "")
        dfd = dfd_generator_tool(req_text, rc.plan.get("project_type", "default"), rc.company_profile)
        sow_text = f"{sow_text}\n\nSection 11: Data Flow Diagram\n{dfd.get('dfd_mermaid', '')}"

        rc.plan.setdefault("drafts", []).append(sow_text)
        rc.provider_log.append(
            {
                "provider": result.get("provider_used"),
                "model": result.get("model_used"),
                "tokens": result.get("tokens_used"),
                "latency_ms": result.get("latency_ms"),
                "cost_estimate": result.get("cost_estimate"),
            }
        )
        rc.plan["dfd"] = dfd
        return sow_text, rc

SOWDrafter = SOWDrafterAgent
