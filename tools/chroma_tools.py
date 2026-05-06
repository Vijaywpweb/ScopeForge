from __future__ import annotations

import time

import chromadb
from sentence_transformers import SentenceTransformer

from config import CHROMA_PATH, MOCK_MODE
from mocks.mock_chroma import mock_chroma_query, mock_chroma_write, mock_embedding_model


def get_chroma_client():
    return chromadb.PersistentClient(path=CHROMA_PATH)


def embedding_model(chunks) -> list:
    if MOCK_MODE:
        return mock_embedding_model()

    last_exc = None
    for _ in range(3):
        try:
            model = SentenceTransformer("all-MiniLM-L6-v2")
            return model.encode(chunks).tolist()
        except Exception as exc:
            last_exc = exc
            time.sleep(0.3)
    if last_exc:
        raise last_exc
    return []


def chroma_write_tool(collection, documents, embeddings, ids, metadatas) -> dict:
    if MOCK_MODE:
        return mock_chroma_write()

    client = get_chroma_client()
    col = client.get_or_create_collection(collection)
    col.upsert(documents=documents, embeddings=embeddings, ids=ids, metadatas=metadatas)
    return {"added": len(ids), "collection": collection}


def chroma_query_tool(collection, query_text, n_results=5, where=None) -> dict:
    if MOCK_MODE:
        return mock_chroma_query()

    client = get_chroma_client()
    col = client.get_or_create_collection(collection)
    query_embedding = embedding_model([query_text])[0]
    results = col.query(query_embeddings=[query_embedding], n_results=n_results, where=where)
    return results
