from __future__ import annotations

import asyncio
import base64
import glob
import json
import os
import shutil
import threading
import time
from datetime import datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import BackgroundTasks, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sse_starlette.sse import EventSourceResponse

from api import admin_routes, analytics_routes, llm_routes
from config import RUNS_ACTIVE_DIR, RUNS_FAILED_DIR, TASKSHEETS_DIR
from scopeforge import run_agent
from tools.chroma_tools import chroma_query_tool, chroma_write_tool, embedding_model, get_chroma_client
from tools.db_tools import sql_query_tool
from tools.preflight_check_tool import preflight_check_tool

app = FastAPI(title="ScopeForge API", version="5.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics_routes.router, prefix="/api/analytics")
app.include_router(admin_routes.router, prefix="/api/admin")
app.include_router(llm_routes.router, prefix="/api/llm")

_run_results: dict[str, dict[str, Any]] = {}


def _active_run_path(run_id: str) -> str:
    os.makedirs(RUNS_ACTIVE_DIR, exist_ok=True)
    return os.path.join(RUNS_ACTIVE_DIR, f"{run_id}.json")


def _failed_run_path(run_id: str) -> str:
    os.makedirs(RUNS_FAILED_DIR, exist_ok=True)
    return os.path.join(RUNS_FAILED_DIR, f"{run_id}.json")


def _read_json(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _write_json(path: str, data: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def _run_pipeline(run_id: str, file_bytes: bytes, filename: str, config: dict, company_profile: dict) -> None:
    path = _active_run_path(run_id)
    try:
        # Initial progress marker
        _write_json(
            path,
            {
                "run_id": run_id,
                "current_step": "running",
                "score": 0.0,
                "retry_count": 0,
                "cache_result": {},
                "task_list": [],
                "started_at": datetime.now().isoformat(),
            },
        )
        result = run_agent(file_bytes, filename, config, company_profile)
        final_data = {
            "run_id": run_id,
            "current_step": "audit_complete",
            "score": result.get("score", 0.0),
            "retry_count": max(result.get("attempts", 1) - 1, 0),
            "cache_result": {"hit_type": result.get("cache_hit_type", "miss")},
            "task_list": result.get("task_list", []),
            "result": result,
            "completed_at": datetime.now().isoformat(),
        }
        _run_results[run_id] = final_data
        _write_json(path, final_data)
    except Exception as exc:
        failed = {
            "run_id": run_id,
            "current_step": "failed",
            "error": str(exc),
            "error_log": [str(exc)],
            "failed_at": datetime.now().isoformat(),
        }
        _run_results[run_id] = failed
        _write_json(path, failed)
        _write_json(_failed_run_path(run_id), failed)


@app.post("/api/generate")
def generate(payload: dict, background_tasks: BackgroundTasks):
    _ = background_tasks
    filename = payload.get("filename")
    file_b64 = payload.get("file_b64")
    config = payload.get("config", {})
    company_profile = payload.get("company_profile", {})
    if not filename or not file_b64:
        raise HTTPException(status_code=400, detail="filename and file_b64 are required")

    try:
        file_bytes = base64.b64decode(file_b64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid base64 payload: {exc}") from exc

    run_id = f"run_{int(time.time())}_{uuid4().hex[:8]}"
    thread = threading.Thread(target=_run_pipeline, args=(run_id, file_bytes, filename, config, company_profile), daemon=True)
    thread.start()
    return {"run_id": run_id}


@app.get("/api/generate/{run_id}/stream")
async def stream_run(run_id: str):
    path = _active_run_path(run_id)

    async def event_generator():
        started = time.time()
        while True:
            if time.time() - started > 600:
                break
            if os.path.exists(path):
                state = _read_json(path)
                payload = {
                    "current_step": state.get("current_step", ""),
                    "score": state.get("score", 0),
                    "retry_count": state.get("retry_count", 0),
                    "cache_result": state.get("cache_result", {}),
                    "task_list": state.get("task_list", []),
                }
                yield {"data": json.dumps(payload)}
                if state.get("current_step") in ("audit_complete", "failed"):
                    break
            await asyncio.sleep(1.5)

    return EventSourceResponse(event_generator())


@app.get("/api/generate/{run_id}/status")
def generate_status(run_id: str):
    path = _active_run_path(run_id)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Run not found")
    return _read_json(path)


@app.get("/api/generate/{run_id}/plan")
def generate_plan(run_id: str):
    status = generate_status(run_id)
    return status.get("plan", {}).get("execution_plan", status.get("result", {}).get("plan_name", {}))


@app.get("/api/generate/{run_id}/tasks")
def generate_tasks(run_id: str):
    status = generate_status(run_id)
    return status.get("task_list", [])


@app.get("/api/generate/{run_id}/task-validations")
def task_validations(run_id: str):
    query = "SELECT * FROM task_validations WHERE run_id=%s ORDER BY validated_at DESC"
    return sql_query_tool(query, (run_id,))


@app.get("/api/generate/{run_id}/tasksheet")
def tasksheet_download(run_id: str):
    path = os.path.join(TASKSHEETS_DIR, f"{run_id}_tasks.xlsx")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Tasksheet not found")
    return FileResponse(path, filename=f"{run_id}_tasks.xlsx")


@app.delete("/api/generate/{run_id}")
def cancel_run(run_id: str):
    src = _active_run_path(run_id)
    dst = _failed_run_path(run_id)
    if not os.path.exists(src):
        raise HTTPException(status_code=404, detail="Run not found")
    shutil.move(src, dst)
    return {"cancelled": True}


@app.post("/api/generate/{run_id}/retry")
def retry_run(run_id: str):
    failed_path = _failed_run_path(run_id)
    if not os.path.exists(failed_path):
        raise HTTPException(status_code=404, detail="Failed run not found")
    data = _read_json(failed_path)
    filename = data.get("filename", "retry_input.txt")
    file_bytes = data.get("file_bytes")
    if isinstance(file_bytes, str):
        file_bytes = file_bytes.encode("utf-8")
    if not file_bytes:
        file_bytes = b"Retry request without original bytes"
    thread = threading.Thread(
        target=_run_pipeline,
        args=(run_id, file_bytes, filename, data.get("config", {}), data.get("company_profile", {})),
        daemon=True,
    )
    thread.start()
    return {"run_id": run_id}


@app.get("/api/sops")
def list_sops(
    search: str | None = Query(default=None),
    type: str | None = Query(default=None),
    sort: str = Query(default="generated_at"),
    limit: int = Query(default=100),
):
    query = "SELECT * FROM sow_audit WHERE 1=1"
    params: list[Any] = []
    if search:
        query += " AND client LIKE %s"
        params.append(f"%{search}%")
    if type:
        query += " AND project_type=%s"
        params.append(type)
    safe_sort = sort if sort in {"generated_at", "score", "client", "project_type"} else "generated_at"
    query += f" ORDER BY {safe_sort} DESC LIMIT %s"
    params.append(limit)
    return sql_query_tool(query, tuple(params))


@app.get("/api/sops/{sow_id}")
def get_sop(sow_id: str):
    rows = sql_query_tool("SELECT * FROM sow_audit WHERE run_id=%s OR id=%s LIMIT 1", (sow_id, sow_id))
    if not rows:
        raise HTTPException(status_code=404, detail="SOW not found")
    return rows[0]


@app.get("/api/sops/{sow_id}/download")
def download_sop(sow_id: str):
    matches = glob.glob(os.path.join("output", f"{sow_id}*.xlsx"))
    if not matches:
        raise HTTPException(status_code=404, detail="SOW file not found")
    path = matches[0]
    return FileResponse(path, filename=os.path.basename(path))


@app.get("/api/health")
def health():
    return preflight_check_tool(["chromadb", "mysql", "anthropic"])


@app.get("/api/runs/active")
def runs_active():
    os.makedirs(RUNS_ACTIVE_DIR, exist_ok=True)
    result = []
    for path in Path(RUNS_ACTIVE_DIR).glob("*.json"):
        data = _read_json(str(path))
        result.append({"run_id": data.get("run_id", path.stem), "current_step": data.get("current_step", "")})
    return result


@app.get("/api/runs/failed")
def runs_failed():
    os.makedirs(RUNS_FAILED_DIR, exist_ok=True)
    result = []
    for path in Path(RUNS_FAILED_DIR).glob("*.json"):
        data = _read_json(str(path))
        result.append({"run_id": data.get("run_id", path.stem), "error_log": data.get("error_log", [])})
    return result


@app.get("/api/stats/summary")
def stats_summary():
    month_count = sql_query_tool(
        "SELECT COUNT(*) AS total FROM sow_audit WHERE MONTH(generated_at)=MONTH(NOW()) AND YEAR(generated_at)=YEAR(NOW())"
    )
    avg_score = sql_query_tool("SELECT AVG(score) AS avg_score FROM sow_audit")
    cache_breakdown = sql_query_tool("SELECT cache_hit_type, COUNT(*) AS cnt FROM sow_audit GROUP BY cache_hit_type")
    return {
        "this_month_count": (month_count[0].get("total") if month_count else 0),
        "avg_score": (avg_score[0].get("avg_score") if avg_score else 0),
        "cache_hit_breakdown": cache_breakdown,
    }


@app.get("/api/registry")
def registry():
    names = [
        ("T01", "preflight_check_tool", "PreflightAgent"),
        ("T02", "plan_builder_tool", "PlannerAgent"),
        ("T03", "task_creator_tool", "TaskCreatorAgent"),
        ("T04", "task_validator_tool", "TaskValidatorAgent"),
        ("T05", "semantic_cache_tool", "SemanticCacheAgent"),
        ("T06", "dfd_generator_tool", "SOWDrafterAgent"),
        ("T07", "tasksheet_writer_tool", "TaskCreatorAgent"),
        ("T08", "sql_query_tool", "DataLookupAgent"),
        ("T09", "pricing_tool", "DataLookupAgent"),
        ("T10", "audit_db_tool", "AuditLoggerAgent"),
        ("T11", "embedding_model", "ChunkerAgent"),
        ("T12", "chroma_write_tool", "ChunkerAgent"),
        ("T13", "chroma_query_tool", "KBRetrieverAgent"),
        ("T14", "template_loader", "TemplateFetcherAgent"),
        ("T15", "llm_generate_tool", "SOWDrafterAgent"),
        ("T16", "llm_provider_router_tool", "SOWDrafterAgent"),
        ("T17", "cosine_similarity", "ValidatorAgent"),
        ("T18", "keyword_coverage", "ValidatorAgent"),
        ("T19", "xlsx_builder", "FormatterAgent"),
        ("T20", "mock_preflight_check", "PreflightAgent"),
        ("T21", "mock_plan_builder", "PlannerAgent"),
        ("T22", "mock_task_creator", "TaskCreatorAgent"),
        ("T23", "mock_task_validator", "TaskValidatorAgent"),
        ("T24", "mock_semantic_cache", "SemanticCacheAgent"),
        ("T25", "mock_dfd_generator", "SOWDrafterAgent"),
        ("T26", "mock_sql_query", "DataLookupAgent"),
        ("T27", "mock_pricing_tool", "DataLookupAgent"),
        ("T28", "mock_audit_db_tool", "AuditLoggerAgent"),
        ("T29", "mock_chroma_query", "KBRetrieverAgent"),
        ("T30", "mock_chroma_write", "ChunkerAgent"),
        ("T31", "mock_embedding_model", "ChunkerAgent"),
        ("T32", "run_agent", "OrchestratorAgent"),
    ]
    return [{"tool_id": tool_id, "name": name, "agent": agent} for tool_id, name, agent in names]


@app.post("/api/kb/add")
async def kb_add(file: UploadFile = File(...)):
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")
    emb = embedding_model([text])[0]
    doc_id = f"kb_{int(time.time())}_{uuid4().hex[:6]}"
    result = chroma_write_tool(
        "sow_knowledge",
        [text],
        [emb],
        [doc_id],
        [{"filename": file.filename, "uploaded_at": datetime.now().isoformat()}],
    )
    return {"added": result.get("added", 1), "id": doc_id}


@app.get("/api/kb/docs")
def kb_docs(collection: str = Query(default="sow_knowledge"), limit: int = Query(default=200)):
    client = get_chroma_client()
    col = client.get_or_create_collection(collection)
    result = col.get(limit=limit, include=["documents", "metadatas"])
    ids = result.get("ids", [])
    documents = result.get("documents", []) or []
    metadatas = result.get("metadatas", []) or []
    docs = []
    for i, doc_id in enumerate(ids):
        meta = metadatas[i] if i < len(metadatas) else {}
        docs.append({
            "id": doc_id,
            "title": meta.get("filename", doc_id),
            "client": meta.get("client", ""),
            "type": meta.get("type", ""),
            "score": meta.get("score", None),
            "tags": meta.get("tags", ""),
            "updated": meta.get("uploaded_at", ""),
            "snippet": (documents[i][:120] if i < len(documents) else ""),
        })
    return docs


@app.delete("/api/kb/{doc_id}")
def kb_delete(doc_id: str, collection: str = Query(default="sow_knowledge")):
    client = get_chroma_client()
    col = client.get_or_create_collection(collection)
    col.delete(ids=[doc_id])
    return {"deleted": True, "id": doc_id}


@app.get("/api/kb/stats")
def kb_stats():
    client = get_chroma_client()
    collections = client.list_collections()
    stats = []
    for col in collections:
        count = 0
        try:
            queried = chroma_query_tool(col.name, "status", n_results=1000)
            raw = queried.get("documents", [])
            docs = raw[0] if raw and isinstance(raw[0], list) else raw
            count = len(docs)
        except Exception:
            count = 0
        stats.append({"collection": col.name, "count": count})
    return {"collections": stats}
