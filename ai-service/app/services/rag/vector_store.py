"""
services/rag/vector_store.py — ChromaDB Vector Database Manager.

Manages persistent vector storage using ChromaDB locally.
Supports collection querying, document upserts, and multi-tenant metadata filtering.

Collections:
  - hr_policies: HR policies, handbook, company rules
  - training_docs: Training modules, career paths
  - general_docs: Uploaded PDFs, announcements, news
"""

import os
from typing import Any, Optional
from app.config import get_settings
from app.services.rag.embedding_service import EmbeddingService
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()

CHROMA_PERSIST_DIR = os.path.join(os.getcwd(), "data", "chroma_db")

class VectorStore:
    """
    Local ChromaDB wrapper providing collection management and similarity search.
    """

    def __init__(self, embedding_service: EmbeddingService, persist_directory: str = CHROMA_PERSIST_DIR) -> None:
        self.embedding_service = embedding_service
        self.persist_directory = persist_directory
        self._client = None
        os.makedirs(self.persist_directory, exist_ok=True)

    def _get_client(self):
        if self._client is None:
            import chromadb
            from chromadb.config import Settings as ChromaSettings
            logger.info(f"Initializing persistent ChromaDB client at: {self.persist_directory}")
            self._client = chromadb.PersistentClient(
                path=self.persist_directory,
                settings=ChromaSettings(anonymized_telemetry=False)
            )
        return self._client

    def get_or_create_collection(self, name: str):
        """Get or create a named ChromaDB collection."""
        client = self._get_client()
        return client.get_or_create_collection(
            name=name,
            metadata={"hnsw:space": "cosine"}
        )

    def add_documents(
        self,
        collection_name: str,
        ids: list[str],
        documents: list[str],
        metadatas: list[dict[str, Any]],
    ) -> int:
        """
        Embed and upsert documents into the specified ChromaDB collection.
        """
        if not documents:
            return 0

        embeddings = self.embedding_service.embed_documents(documents)
        collection = self.get_or_create_collection(collection_name)

        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas
        )

        logger.info(f"Indexed {len(documents)} document chunk(s) into collection '{collection_name}'")
        return len(documents)

    def search(
        self,
        collection_name: str,
        query: str,
        n_results: int = 5,
        tenant_id: Optional[str] = None,
    ) -> list[dict[str, Any]]:
        """
        Perform vector similarity search for a query string.
        Returns list of results with document text, metadata, and similarity score.
        """
        query_embedding = self.embedding_service.embed_text(query)
        if not query_embedding:
            return []

        collection = self.get_or_create_collection(collection_name)
        
        where_clause = {}
        if tenant_id and tenant_id != "default":
            where_clause["tenant_id"] = tenant_id

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where=where_clause if where_clause else None,
            include=["documents", "metadatas", "distances"]
        )

        formatted_results = []
        if results and results.get("documents") and results["documents"][0]:
            docs = results["documents"][0]
            metas = results["metadatas"][0] if results.get("metadatas") else [{}] * len(docs)
            distances = results["distances"][0] if results.get("distances") else [1.0] * len(docs)

            for doc, meta, dist in zip(docs, metas, distances):
                # Cosine distance to similarity conversion: similarity = 1 - distance
                similarity = max(0.0, 1.0 - float(dist))
                formatted_results.append({
                    "text": doc,
                    "metadata": meta,
                    "score": round(similarity, 4),
                    "collection": collection_name,
                })

        return formatted_results

    def list_collections(self) -> list[str]:
        """List all available ChromaDB collections."""
        client = self._get_client()
        collections = client.list_collections()
        return [c.name for c in collections]
