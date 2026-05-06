from __future__ import annotations


def mock_preflight_check() -> dict:
    return {
        "chromadb": {"status": "ok", "latency_ms": 12, "error": None},
        "mysql": {"status": "ok", "latency_ms": 8, "error": None},
        "anthropic": {"status": "ok", "latency_ms": 45, "error": None},
    }


def mock_preflight_fail_scenario(service: str) -> dict:
    result = mock_preflight_check()
    if service in result:
        result[service] = {"status": "fail", "latency_ms": result[service]["latency_ms"], "error": f"{service} unavailable"}
    return result
