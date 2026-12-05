"""
services/rag/retriever.py — Knowledge Retriever Component.

Retrieves top-k relevant knowledge chunks across ChromaDB vector collections
filtered by similarity score and intent mapping.
"""

from dataclasses import dataclass
from typing import Any, Optional
from app.models.chat_models import Intent
from app.services.rag.vector_store import VectorStore
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


@dataclass
class RetrievedChunk:
    text: str
    source_type: str
    title: str
    score: float
    collection: str
    metadata: dict[str, Any]


class Retriever:
    """
    Retriever that maps queries / intents to vector search collections
    and filters by score threshold.
    """

    INTENT_COLLECTION_MAP = {
        Intent.HR_POLICY: ["hr_policies", "general_docs"],
        Intent.TRAINING_RECOMMENDATION: ["training_docs", "general_docs"],
        Intent.CAREER_ADVICE: ["training_docs", "general_docs"],
        Intent.PDF_SUMMARY: ["general_docs"],
        Intent.ANNOUNCEMENT: ["general_docs", "hr_policies"],
        Intent.RECOGNITION: ["general_docs"],
        Intent.SURVEY_ANALYSIS: ["general_docs"],
        Intent.GENERAL_CHAT: ["hr_policies", "training_docs", "general_docs"],
    }

    def __init__(self, vector_store: VectorStore, default_min_score: float = 0.3) -> None:
        self.vector_store = vector_store
        self.default_min_score = default_min_score

    def retrieve(
        self,
        query: str,
        intent: str = Intent.GENERAL_CHAT,
        collection: Optional[str] = None,
        top_k: int = 5,
        min_score: Optional[float] = None,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> list[RetrievedChunk]:
        """
        Retrieve relevant knowledge chunks matching query and intent.
        """
        score_threshold = min_score if min_score is not None else self.default_min_score

        # Determine target collections
        if collection and collection != "all":
            collections_to_search = [collection]
        else:
            collections_to_search = self.INTENT_COLLECTION_MAP.get(
                intent, ["hr_policies", "training_docs", "general_docs"]
            )

        all_results = []
        for coll in collections_to_search:
            try:
                results = self.vector_store.search(
                    collection_name=coll,
                    query=query,
                    n_results=top_k,
                    tenant_id=tenant_id,
                    tenant_ids=tenant_ids,
                )
                all_results.extend(results)
            except Exception as e:
                logger.warning(f"Failed to query collection '{coll}': {e}")

        # Deduplicate and filter by threshold score
        dedup_map = {}
        for r in all_results:
            text = r["text"]
            score = r["score"]
            if score >= score_threshold:
                if text not in dedup_map or dedup_map[text]["score"] < score:
                    dedup_map[text] = r

        sorted_results = sorted(dedup_map.values(), key=lambda x: x["score"], reverse=True)[:top_k]

        chunks = [
            RetrievedChunk(
                text=item["text"],
                source_type=item["metadata"].get("source_type", "general"),
                title=item["metadata"].get("title", "Document"),
                score=item["score"],
                collection=item["collection"],
                metadata=item["metadata"],
            )
            for item in sorted_results
        ]

        logger.info(
            f"Retrieved {len(chunks)} relevant chunk(s) for query='{query[:30]}...' "
            f"intent='{intent}' threshold={score_threshold}"
        )
        return chunks
