from __future__ import annotations

from fastapi import APIRouter
from tools.db_tools import sql_query_tool

router = APIRouter()


@router.get("/volume")
def volume():
    return sql_query_tool(
        "SELECT DATE(generated_at) date, COUNT(*) count FROM sow_audit GROUP BY DATE(generated_at) ORDER BY date DESC LIMIT 30"
    )


@router.get("/scores")
def scores():
    return sql_query_tool("SELECT score FROM sow_audit WHERE score IS NOT NULL")


@router.get("/passfail")
def passfail():
    return sql_query_tool(
        "SELECT project_type, SUM(score>=0.8) passed, SUM(score<0.8) failed FROM sow_audit GROUP BY project_type"
    )


@router.get("/retries")
def retries():
    return sql_query_tool("SELECT attempts, COUNT(*) count FROM sow_audit GROUP BY attempts")


@router.get("/cache")
def cache():
    return sql_query_tool("SELECT cache_hit_type, COUNT(*) count, AVG(score) avg_score FROM sow_audit GROUP BY cache_hit_type")


@router.get("/types")
def types():
    return sql_query_tool(
        "SELECT project_type, COUNT(*) count, AVG(score) avg_score FROM sow_audit GROUP BY project_type ORDER BY count DESC"
    )


@router.get("/clients")
def clients():
    return sql_query_tool(
        "SELECT client, COUNT(*) count, AVG(score) avg_score FROM sow_audit GROUP BY client ORDER BY count DESC LIMIT 20"
    )


@router.get("/task_validation")
def task_validation():
    return sql_query_tool(
        "SELECT t.agent, COUNT(*) total, SUM(tv.passed) passed FROM task_validations tv "
        "JOIN tasks t ON tv.task_id=t.task_id WHERE tv.phase='post' GROUP BY t.agent"
    )


@router.get("/provider_cost")
def provider_cost():
    return sql_query_tool(
        "SELECT provider_used, COUNT(*) runs, SUM(cost_estimate) total_cost FROM sow_audit GROUP BY provider_used"
    )
