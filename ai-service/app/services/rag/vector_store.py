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

# Use __file__-anchored path so ChromaDB resolves correctly regardless of
# the working directory at server startup (os.getcwd() is NOT reliable).
# Path depth: ai-service/app/services/rag/vector_store.py  (4 dirs from root)
# dirname x4: rag -> services -> app -> ai-service (ROOT)
_THIS_FILE = os.path.abspath(__file__)                  # .../ai-service/app/services/rag/vector_store.py
_AI_SERVICE_ROOT = os.path.dirname(                     # .../ai-service
    os.path.dirname(                                    # .../ai-service/app
        os.path.dirname(                                # .../ai-service/app/services
            os.path.dirname(_THIS_FILE)                 # .../ai-service/app/services/rag
        )
    )
)
CHROMA_PERSIST_DIR = os.path.join(_AI_SERVICE_ROOT, "data", "chroma_db")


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
        tenant_ids: Optional[list[str]] = None,
    ) -> list[dict[str, Any]]:
        """
        Perform vector similarity search for a query string.
        Returns list of results with document text, metadata, and similarity score.
        """
        if tenant_ids is not None and len(tenant_ids) == 0:
            return []

        query_embedding = self.embedding_service.embed_text(query)
        if not query_embedding:
            return []

        collection = self.get_or_create_collection(collection_name)
        
        where_clause = None
        if tenant_ids is not None:
            # Chroma's metadata filter supports an explicit membership query;
            # keep the tenant restriction in a single predicate so every
            # collection query applies the same server-derived allowlist.
            where_clause = {"tenant_id": {"$in": tenant_ids}}
        elif tenant_id and tenant_id != "default":
            where_clause = {"tenant_id": tenant_id}

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where=where_clause,
            include=["documents", "metadatas", "distances"]
        )

        formatted_results = []
        if results and results.get("documents") and results["documents"][0]:
            docs = results["documents"][0]
            metas = results["metadatas"][0] if results.get("metadatas") else [{}] * len(docs)
            distances = results["distances"][0] if results.get("distances") else [1.0] * len(docs)

            for doc, meta, dist in zip(docs, metas, distances):
                # Defense-in-depth: for non-privileged callers (tenant_ids is not None),
                # never return chunks marked HR_ADMIN or unpublished even if legacy tenant_id='default'.
                if tenant_ids is not None:
                    if str(meta.get("audience", "")).upper() == "HR_ADMIN" or meta.get("is_published") is False:
                        continue
                # Cosine distance to similarity conversion: similarity = 1 - distance
                similarity = max(0.0, 1.0 - float(dist))
                formatted_results.append({
                    "text": doc,
                    "metadata": meta,
                    "score": round(similarity, 4),
                    "collection": collection_name,
                })

        return formatted_results

    def delete_by_metadata(self, collection_name: str, where: dict[str, Any]) -> bool:
        """
        Delete chunks matching a ChromaDB metadata filter from the given collection.
        Returns True if deletion succeeded without error.
        """
        if not where:
            return False
        collection = self.get_or_create_collection(collection_name)
        collection.delete(where=where)
        logger.info(f"Deleted chunks matching {where} from collection '{collection_name}'")
        return True

    def list_collections(self) -> list[str]:
        """List all available ChromaDB collections."""
        client = self._get_client()
        collections = client.list_collections()
        return [c.name for c in collections]
