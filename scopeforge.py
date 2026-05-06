from __future__ import annotations

import argparse
import json
import os
import time
from pathlib import Path

import config as config_module
from agents.audit_logger import AuditLoggerAgent as AuditLogger
from agents.chunker import ChunkerAgent as Chunker
from agents.data_lookup import DataLookupAgent as DataLookup
from agents.doc_parser import DocParserAgent as DocParser
from agents.formatter import FormatterAgent as Formatter
from agents.kb_retriever import KBRetrieverAgent as KBRetriever
from agents.orchestrator import OrchestratorAgent as Orchestrator
from agents.planner_agent import PlannerAgent
from agents.preflight_agent import PreflightAgent
from agents.retry_coordinator import RetryCoordinatorAgent as RetryCoordinator
from agents.semantic_cache_agent import SemanticCacheAgent
from agents.sow_drafter import SOWDrafterAgent as SOWDrafter
from agents.task_creator import TaskCreatorAgent
from agents.task_tracker import TaskTrackerAgent as TaskTracker
from agents.task_validator import TaskValidatorAgent
from agents.template_fetcher import TemplateFetcherAgent as TemplateFetcher
from agents.validator import ValidatorAgent as Validator
from config import MATCH_THRESHOLD, MAX_RETRIES, RUNS_FAILED_DIR
from run_context import RunContext


def run_agent(file_bytes: bytes, filename: str, config: dict, company_profile: dict) -> dict:
    rc = None
    tracker = TaskTracker()
    validator = TaskValidatorAgent()
    _ = validator
    try:
        # 0a Preflight
        rc = RunContext(run_id="init", company_profile=company_profile)
        rc = PreflightAgent().run(rc)

        # 1 Orchestrate
        rc, file_bytes = Orchestrator().run(file_bytes, filename, config, company_profile)
        project_type = rc.plan["project_type"]
        client_name = rc.plan["client_name"]

        # 0 Plan
        summary = f"Project:{project_type} Client:{client_name} File:{filename}"
        rc = PlannerAgent().run(rc, summary, project_type)

        # 2 Parse
        text, rc = DocParser().run(file_bytes, rc.plan["file_type"], rc)

        # 0b Task Creator
        rc = TaskCreatorAgent().run(rc, text[:500])

        # 3 Chunk
        rc = Chunker().run(text, rc)

        # 4 KB Retrieve
        kb_docs, rc = KBRetriever().run(text, rc)

        # 4b Semantic cache
        rc = SemanticCacheAgent().run(text, rc)

        # 5 Template
        template, rc = TemplateFetcher().run(project_type, rc)

        # 6 Data
        db_data, rc = DataLookup().run(client_name, project_type, rc)

        # Start task tracker
        tracker.start(rc.run_id, rc.task_list)

        # 7-8 Draft+Validate retry loop
        sow_text = ""
        score_dict: dict = {}
        feedback = ""
        for attempt in range(1, MAX_RETRIES + 1):
            t0 = time.time()
            tracker.update(rc.run_id, f"drafting_{attempt}", "running", t0)
            sow_text, rc = SOWDrafter().run(text, rc, template, db_data, kb_docs, attempt, feedback)
            tracker.update(rc.run_id, f"drafting_{attempt}", "passed", t0)
            score_dict, rc = Validator().run(sow_text, text, template, rc)
            should_retry, feedback, rc = RetryCoordinator().run(score_dict, attempt, rc)
            rc.retry_count = attempt - 1
            if not should_retry:
                break

        # 9 Format
        file_path, rc = Formatter().run(sow_text, rc, score_dict, text)

        # 10 Audit
        rc = AuditLogger().run(sow_text, rc, score_dict, client_name)

        overall_score = score_dict.get("overall_score", score_dict.get("score", 0))
        return {
            "run_id": rc.run_id,
            "file_path": file_path,
            "score": overall_score,
            "attempts": rc.retry_count + 1,
            "cache_hit_type": rc.cache_result.get("hit_type", "miss"),
            "plan_name": rc.plan.get("execution_plan", {}).get("plan_name", ""),
            "success": overall_score >= MATCH_THRESHOLD,
            "task_list": rc.task_list,
        }
    except Exception as e:
        if rc:
            rc.log_error("ERR_000", str(e), "Pipeline")
            os.makedirs(RUNS_FAILED_DIR, exist_ok=True)
            rc.save(f"{RUNS_FAILED_DIR}{rc.run_id}.json")
        raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run ScopeForge agent pipeline")
    parser.add_argument("--file", type=str, default=None, help="Path to input file")
    parser.add_argument("--text", type=str, default=None, help="Inline text input")
    parser.add_argument("--client", type=str, default="Acme Corp", help="Client name")
    parser.add_argument("--project-type", type=str, default="web_app", help="Project type")
    parser.add_argument("--company-profile", type=str, default=None, help="JSON string for company profile")
    parser.add_argument("--mock", action="store_true", help="Set MOCK_MODE=True")
    args = parser.parse_args()

    if args.mock:
        os.environ["MOCK_MODE"] = "True"
        config_module.MOCK_MODE = True

    if args.company_profile:
        company_profile = json.loads(args.company_profile)
    else:
        company_profile = {"client_name": args.client, "name": args.client, "project_type": args.project_type}

    if args.file:
        input_path = Path(args.file)
        file_bytes = input_path.read_bytes()
        filename = input_path.name
    else:
        text = args.text or ""
        file_bytes = text.encode("utf-8")
        filename = "input.txt"

    result = run_agent(file_bytes=file_bytes, filename=filename, config={}, company_profile=company_profile)
    print(json.dumps(result, indent=2))
