from __future__ import annotations

from run_context import RunContext
from tools.chroma_tools import chroma_query_tool


class KBRetrieverAgent:
    def run(self, req_text, rc: RunContext) -> tuple[list, RunContext]:
        results = chroma_query_tool("sow_knowledge", req_text, n_results=5)
        raw_dist = results.get("distances", [])
        raw_docs = results.get("documents", [])
        distances = raw_dist[0] if raw_dist and isinstance(raw_dist[0], list) else raw_dist
        documents = raw_docs[0] if raw_docs and isinstance(raw_docs[0], list) else raw_docs
        pairs = sorted(zip(distances, documents), key=lambda x: x[0])
        docs = [doc for _, doc in pairs[:5]]
        rc.plan["kb_docs"] = docs
        return docs, rc
