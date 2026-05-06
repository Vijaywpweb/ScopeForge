from __future__ import annotations


def mock_sql_query() -> list[dict]:
    return [{"client_id": "C001", "name": "Acme Corp", "tier": "premium", "industry": "Fintech"}]


def mock_pricing_tool() -> dict:
    return {
        "rate_per_day": 850,
        "total_estimate": 42500,
        "breakdown": [
            {"phase": "Discovery", "days": 5, "cost": 4250},
            {"phase": "Implementation", "days": 30, "cost": 25500},
            {"phase": "Validation", "days": 10, "cost": 8500},
            {"phase": "UAT & Handover", "days": 5, "cost": 4250},
        ],
    }


def mock_audit_db_tool() -> dict:
    return {"row_id": "mock-001", "success": True}
