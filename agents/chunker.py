from __future__ import annotations

from run_context import RunContext
from tools.chroma_tools import chroma_write_tool, embedding_model


class ChunkerAgent:
    def run(self, text, rc: RunContext) -> RunContext:
        chunk_size = 512
        overlap = 64
        chunks = []
        start = 0
        while start < len(text):
            chunks.append(text[start : start + chunk_size])
            start += chunk_size - overlap

        embeddings = embedding_model(chunks)
        ids = [f"{rc.run_id}_chunk_{i}" for i in range(len(chunks))]
        metadatas = [{"run_id": rc.run_id, "chunk_index": i} for i in range(len(chunks))]
        chroma_write_tool(f"requirements_{rc.run_id}", chunks, embeddings, ids, metadatas)
        rc.plan["chunks_count"] = len(chunks)
        return rc
