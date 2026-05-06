from __future__ import annotations


def mock_plan_builder(complexity: str = "MEDIUM") -> dict:
    return {
        "plan_name": "Acme Corp Fintech Platform Plan",
        "complexity": complexity,
        "agents_needed": [
            "Preflight Agent",
            "Parser Agent",
            "Retriever Agent",
            "Cache Agent",
            "Planner Agent",
            "SOW Drafter Agent",
            "Task Validator Agent",
            "Delivery Agent",
        ],
        "token_budget": 2000,
        "retry_strategy": "STRICT" if complexity == "HIGH" else "FAST",
        "deadline_flag": False,
        "company_steps": [
            "1. Parse requirements",
            "2. Retrieve KB",
            "3. Check cache",
            "4. Load template",
            "5. Query pricing",
            "6. Draft SOW+DFD",
            "7. Validate",
            "8. Deliver",
        ],
        "estimated_duration_min": 5,
    }
