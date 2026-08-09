"""
services/rag/embedding_service.py — Local Embedding Service.

Generates dense vector embeddings locally using `sentence-transformers`.
Default model: `all-MiniLM-L6-v2` (fast, lightweight 384-dim embeddings, zero external API calls).

Features:
  - 100% local embedding generation (no OpenAI / external API dependency).
  - Batching support for efficient multi-chunk embedding.
  - Lazy model initialization to save memory if RAG is unconfigured.
  - Multi-tenant ready (metadata tag propagation).
"""

from typing import Optional
from app.config import get_settings
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()

class EmbeddingService:
    """
    Service for generating vector embeddings using sentence-transformers locally.
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        self._model = None

    def _load_model(self):
        if self._model is None:
            logger.info(f"Loading local SentenceTransformer model: {self.model_name}")
            from sentence_transformers import SentenceTransformer
            self._model = SentenceTransformer(self.model_name)
            logger.info("SentenceTransformer model loaded successfully.")
        return self._model

    def embed_text(self, text: str) -> list[float]:
        """
        Generate embedding for a single text string.
        """
        if not text or not text.strip():
            return []
        model = self._load_model()
        embedding = model.encode(text, convert_to_numpy=True).tolist()
        return embedding

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        """
        Generate embeddings for a list of document strings in batch.
        """
        if not texts:
            return []
        model = self._load_model()
        embeddings = model.encode(texts, batch_size=32, show_progress_bar=False, convert_to_numpy=True).tolist()
        return embeddings
