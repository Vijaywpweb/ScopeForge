from __future__ import annotations

from run_context import RunContext
from tools.chroma_tools import embedding_model
from tools.semantic_cache_tool import semantic_cache_tool


class SemanticCacheAgent:
    def run(self, req_text, rc: RunContext) -> RunContext:
        embedding = embedding_model([req_text])[0]
        rc.cache_result = semantic_cache_tool(embedding, rc.run_id)
        print(f"Cache hit_type={rc.cache_result.get('hit_type')} similarity={rc.cache_result.get('similarity')}")
        return rc
