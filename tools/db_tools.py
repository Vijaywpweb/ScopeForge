from __future__ import annotations

import json
from datetime import datetime

import mysql.connector
from loguru import logger

from config import (
    FALLBACK_PRICING,
    MOCK_MODE,
    MYSQL_DATABASE,
    MYSQL_HOST,
    MYSQL_PASSWORD,
    MYSQL_PORT,
    MYSQL_USER,
)
from mocks.mock_db import mock_audit_db_tool, mock_pricing_tool, mock_sql_query


def get_mysql_connection():
    return mysql.connector.connect(
        host=MYSQL_HOST,
        port=int(MYSQL_PORT),
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE,
    )


def sql_query_tool(query, params=None) -> list:
    if MOCK_MODE:
        return mock_sql_query()

    conn = None
    cursor = None
    try:
        conn = get_mysql_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())
        return cursor.fetchall()
    except Exception as exc:
        logger.error(f"ERR_006: sql_query_tool failed: {exc}")
        return []
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None and conn.is_connected():
            conn.close()


def pricing_tool(project_type, client_tier, services) -> dict:
    if MOCK_MODE:
        return mock_pricing_tool()

    _ = services
    query = """
        SELECT rate_per_day, project_type, client_tier, service_name, currency
        FROM pricing
        WHERE project_type=%s AND client_tier=%s
        LIMIT 1
    """
    rows = sql_query_tool(query, (project_type, client_tier))
    if not rows:
        return FALLBACK_PRICING.get(project_type, FALLBACK_PRICING["default"])

    row = rows[0]
    rate = float(row.get("rate_per_day") or 0)
    return {
        "rate_per_day": rate,
        "total_estimate": int(rate * 50) if rate else FALLBACK_PRICING.get(project_type, FALLBACK_PRICING["default"])["total_estimate"],
        "project_type": row.get("project_type"),
        "client_tier": row.get("client_tier"),
        "service_name": row.get("service_name"),
        "currency": row.get("currency", "USD"),
    }


def audit_db_tool(sow_id, client, project_type, score, attempts, cache_hit_type, run_id) -> dict:
    if MOCK_MODE:
        return mock_audit_db_tool()

    conn = None
    cursor = None
    payload = {
        "id": sow_id,
        "client": client,
        "project_type": project_type,
        "score": score,
        "attempts": attempts,
        "cache_hit_type": cache_hit_type,
        "run_id": run_id,
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    try:
        conn = get_mysql_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO sow_audit
            (id, client, project_type, score, attempts, cache_hit_type, run_id, generated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                payload["id"],
                payload["client"],
                payload["project_type"],
                payload["score"],
                payload["attempts"],
                payload["cache_hit_type"],
                payload["run_id"],
                payload["generated_at"],
            ),
        )
        conn.commit()
        return {"row_id": sow_id, "success": True}
    except Exception as exc:
        fallback = {"error_code": "ERR_006", "error": str(exc), **payload}
        with open("audit_fallback.log", "a", encoding="utf-8") as f:
            f.write(json.dumps(fallback) + "\n")
        return {"row_id": sow_id, "success": False}
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None and conn.is_connected():
            conn.close()
