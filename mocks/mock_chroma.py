from __future__ import annotations

from mocks.mock_llm import DEMO_SOW_HIGH, DEMO_SOW_MED


def mock_chroma_query() -> dict:
    documents = [
        "Acme Corp treasury modernization SOW with phased rollout and compliance controls.",
        "Northwind mobile onboarding app delivery with KPI instrumentation and retry policy.",
        "Globex API platform implementation with gateway hardening and caching.",
        "Contoso analytics pipeline migration with governance and lineage requirements.",
        "Initech customer support portal SOW including validation workflow design.",
    ]
    metadatas = [
        {"client": "Acme Corp", "project_type": "web_app"},
        {"client": "Northwind", "project_type": "mobile_app"},
        {"client": "Globex", "project_type": "api"},
        {"client": "Contoso", "project_type": "data_platform"},
        {"client": "Initech", "project_type": "web_app"},
    ]
    distances = [0.10, 0.15, 0.20, 0.25, 0.30]
    return {"documents": documents, "metadatas": metadatas, "distances": distances}


def mock_chroma_write() -> dict:
    return {"added": 5, "collection": "mock_test"}


def mock_embedding_model() -> list[list[float]]:
    vec = [round(0.01 * (i % 100), 4) for i in range(384)]
    return [vec.copy(), vec.copy(), vec.copy()]


def mock_semantic_cache(hit_type: str = "miss") -> dict:
    full = {"hit_type": "full", "cached_sow": DEMO_SOW_HIGH, "similarity": 0.91, "sections": []}
    partial = {
        "hit_type": "partial",
        "cached_sow": DEMO_SOW_MED,
        "similarity": 0.71,
        "sections": ["Scope of Work", "Timeline"],
    }
    miss = {"hit_type": "miss", "cached_sow": None, "similarity": 0.42, "sections": []}
    lookup = {"full": full, "partial": partial, "miss": miss}
    return lookup.get(hit_type, miss)
