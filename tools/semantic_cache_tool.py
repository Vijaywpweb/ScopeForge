from __future__ import annotations

import chromadb

from config import CACHE_HIT_THRESHOLD, CACHE_PARTIAL_THRESHOLD, CHROMA_PATH, MOCK_MODE
from mocks.mock_chroma import mock_semantic_cache


def semantic_cache_tool(embedding, run_id) -> dict:
    if MOCK_MODE:
        return mock_semantic_cache()

    miss = {"hit_type": "miss", "cached_sow": None, "similarity": 0.0, "sections": []}
    try:
        client = chromadb.PersistentClient(path=CHROMA_PATH)
        collection = client.get_or_create_collection("sow_versions")
        query = collection.query(query_embeddings=[embedding], n_results=1)
        distances = query.get("distances", [[]])
        if not distances or not distances[0]:
            return miss
        distance = float(distances[0][0])
        similarity = 1.0 - distance
        docs = query.get("documents", [[]])
        cached_sow = docs[0][0] if docs and docs[0] else None

        if similarity >= CACHE_HIT_THRESHOLD:
            return {"hit_type": "full", "cached_sow": cached_sow, "similarity": similarity, "sections": []}
        if similarity >= CACHE_PARTIAL_THRESHOLD:
            return {
                "hit_type": "partial",
                "cached_sow": cached_sow,
                "similarity": similarity,
                "sections": ["Scope of Work", "Project Timeline"],
            }
        return {"hit_type": "miss", "cached_sow": None, "similarity": similarity, "sections": []}
    except Exception:
        return miss
