"""
services/rag/knowledge_service.py — Knowledge Base Management & Indexing Engine.

Handles:
  - Document upload & text chunking (recursive fixed-size with overlap)
  - PDF document extraction using pypdf
  - Database-to-Vector Indexing (PostgreSQL HR policies, trainings, career paths → ChromaDB)
  - Unified Knowledge Search across ChromaDB vector store
"""

import hashlib
import io
from typing import Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.knowledge_models import (
    IndexingReport,
    KnowledgeSearchResponse,
    RetrievedChunkResponse,
    UploadDocumentResponse,
)
from app.repositories.career_path_repository import CareerPathRepository
from app.repositories.hr_policy_repository import HRPolicyRepository
from app.repositories.training_repository import TrainingRepository
from app.services.rag.retriever import Retriever
from app.services.rag.vector_store import VectorStore
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    """
    Split long text into overlapping chunks for embedding generation.
    """
    if not text or not text.strip():
        return []
    
    words = text.split()
    if len(words) <= chunk_size:
        return [text]

    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk_str = " ".join(words[start:end])
        chunks.append(chunk_str)
        start += (chunk_size - overlap)

    return chunks


class KnowledgeService:
    """
    Service for managing knowledge indexing, PDF extraction, DB synchronization, and search.
    """

    SOURCE_COLLECTION_MAP = {
        "hr_policy": "hr_policies",
        "handbook": "hr_policies",
        "company_rules": "hr_policies",
        "training": "training_docs",
        "career_path": "training_docs",
        "internal_news": "general_docs",
        "general": "general_docs",
    }

    def __init__(
        self,
        vector_store: VectorStore,
        retriever: Retriever,
        policy_repo: HRPolicyRepository,
        training_repo: TrainingRepository,
        career_repo: CareerPathRepository,
    ) -> None:
        self.vector_store = vector_store
        self.retriever = retriever
        self.policy_repo = policy_repo
        self.training_repo = training_repo
        self.career_repo = career_repo

    # ── Upload Document / PDF ──────────────────────────────────────────────────

    def upload_document(
        self,
        title: str,
        content: str,
        source_type: str = "general",
        metadata: Optional[dict[str, Any]] = None,
        tenant_id: str = "default",
    ) -> UploadDocumentResponse:
        """
        Upload text document, split into chunks, and store in ChromaDB.
        """
        collection_name = self.SOURCE_COLLECTION_MAP.get(source_type, "general_docs")
        chunks = chunk_text(content)

        if not chunks:
            return UploadDocumentResponse(
                title=title,
                source_type=source_type,
                chunks_indexed=0,
                collection=collection_name,
                tenant_id=tenant_id,
                message="Document contained no text to index.",
            )

        doc_key = hashlib.sha256(f"{tenant_id}:{source_type}:{title}".encode("utf-8")).hexdigest()[:12]
        ids = [f"doc_{doc_key}_{i}" for i in range(len(chunks))]
        meta_base = dict(metadata) if metadata else {}
        meta_base.update({
            "title": title,
            "source_type": source_type,
            "tenant_id": tenant_id,
            "doc_key": doc_key,
        })
        metadatas = [dict(meta_base) for _ in chunks]

        # Remove any stale/orphaned chunks from prior versions of this document
        pg_doc_id = meta_base.get("pg_doc_id")
        if pg_doc_id:
            for coll in set(self.SOURCE_COLLECTION_MAP.values()):
                try:
                    self.vector_store.delete_by_metadata(coll, {"pg_doc_id": str(pg_doc_id)})
                except Exception as exc:
                    logger.warning(f"Cleanup by pg_doc_id failed in '{coll}': {exc}")
        try:
            self.vector_store.delete_by_metadata(collection_name, {"doc_key": doc_key})
        except Exception as exc:
            logger.warning(f"Cleanup by doc_key failed in '{collection_name}': {exc}")

        indexed_count = self.vector_store.add_documents(
            collection_name=collection_name,
            ids=ids,
            documents=chunks,
            metadatas=metadatas,
        )

        return UploadDocumentResponse(
            title=title,
            source_type=source_type,
            chunks_indexed=indexed_count,
            collection=collection_name,
            tenant_id=tenant_id,
            message=f"Successfully indexed {indexed_count} chunk(s) into '{collection_name}'.",
        )

    def extract_and_upload_pdf(
        self,
        filename: str,
        file_bytes: bytes,
        source_type: str = "general",
        tenant_id: str = "default",
    ) -> UploadDocumentResponse:
        """
        Extract text from PDF file bytes using pypdf and index into ChromaDB.
        """
        import pypdf

        pdf_reader = pypdf.PdfReader(io.BytesIO(file_bytes))
        extracted_text = []
        for i, page in enumerate(pdf_reader.pages):
            text = page.extract_text()
            if text:
                extracted_text.append(f"--- Page {i+1} ---\n{text}")

        full_content = "\n".join(extracted_text)
        return self.upload_document(
            title=filename,
            content=full_content,
            source_type=source_type,
            metadata={"filename": filename, "page_count": len(pdf_reader.pages)},
            tenant_id=tenant_id,
        )

    # ── Database to Vector Indexing ───────────────────────────────────────────

    async def index_database(
        self,
        db: Optional[AsyncSession],
        sources: Optional[list[str]] = None,
        tenant_id: str = "default",
    ) -> IndexingReport:
        """
        Fetch records from PostgreSQL (HR policies, trainings, career paths)
        and index them into ChromaDB for semantic RAG search.
        """
        import time
        start_time = time.time()
        counts = {}

        if db is None:
            return IndexingReport(
                indexed_by_source={},
                total_chunks=0,
                duration_seconds=0.0,
                tenant_id=tenant_id,
                message="PostgreSQL DATABASE_URL not set — skipping DB indexing.",
            )

        target_sources = sources or ["hr_policies", "trainings", "career_paths"]

        # 1. HR Policies
        if "hr_policies" in target_sources:
            policies = await self.policy_repo.get_active(db, limit=500)
            p_chunks = 0
            for policy in policies:
                text_block = f"Policy Title: {policy.title}\nCategory: {policy.category}\nContent: {policy.content}"
                res = self.upload_document(
                    title=f"Policy: {policy.title}",
                    content=text_block,
                    source_type="hr_policy",
                    metadata={"db_id": str(policy.id), "category": policy.category or ""},
                    tenant_id=tenant_id,
                )
                p_chunks += res.chunks_indexed
            counts["hr_policies"] = p_chunks

        # 2. Trainings
        if "trainings" in target_sources:
            trainings = await self.training_repo.get_active(db, limit=500)
            t_chunks = 0
            for training in trainings:
                text_block = (
                    f"Training Title: {training.title}\n"
                    f"Target Role: {training.target_role or 'General'}\n"
                    f"Level: {training.level or 'All'}\n"
                    f"Description: {training.description or ''}"
                )
                res = self.upload_document(
                    title=f"Training: {training.title}",
                    content=text_block,
                    source_type="training",
                    metadata={"db_id": str(training.id), "target_role": training.target_role or ""},
                    tenant_id=tenant_id,
                )
                t_chunks += res.chunks_indexed
            counts["trainings"] = t_chunks

        # 3. Career Paths
        if "career_paths" in target_sources:
            paths = await self.career_repo.get_active(db, limit=500)
            cp_chunks = 0
            for cp in paths:
                text_block = (
                    f"Career Path: {cp.title}\n"
                    f"Description: {cp.description or ''}\n"
                    f"Required Skills: {', '.join(cp.required_skills or [])}\n"
                    f"Steps: {cp.steps or []}"
                )
                res = self.upload_document(
                    title=f"Career Path: {cp.title}",
                    content=text_block,
                    source_type="career_path",
                    metadata={"db_id": str(cp.id)},
                    tenant_id=tenant_id,
                )
                cp_chunks += res.chunks_indexed
            counts["career_paths"] = cp_chunks

        total = sum(counts.values())
        elapsed = round(time.time() - start_time, 2)

        return IndexingReport(
            indexed_by_source=counts,
            total_chunks=total,
            duration_seconds=elapsed,
            tenant_id=tenant_id,
            message=f"Indexed {total} chunk(s) across PostgreSQL sources in {elapsed}s.",
        )

    # ── Search ────────────────────────────────────────────────────────────────

    def search(
        self,
        query: str,
        collection: str = "all",
        n_results: int = 5,
        min_score: float = 0.3,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> KnowledgeSearchResponse:
        """
        Execute similarity search against ChromaDB knowledge collections.
        """
        retrieved_chunks = self.retriever.retrieve(
            query=query,
            collection=collection,
            top_k=n_results,
            min_score=min_score,
            tenant_id=tenant_id,
            tenant_ids=tenant_ids,
        )

        response_results = [
            RetrievedChunkResponse(
                text=chunk.text,
                title=chunk.title,
                source_type=chunk.source_type,
                collection=chunk.collection,
                score=chunk.score,
                metadata=chunk.metadata,
            )
            for chunk in retrieved_chunks
        ]

        collections_searched = (
            [collection]
            if collection != "all"
            else list(self.SOURCE_COLLECTION_MAP.values())
        )

        return KnowledgeSearchResponse(
            query=query,
            results=response_results,
            total=len(response_results),
            collections_searched=list(set(collections_searched)),
        )

    def delete_document(
        self,
        doc_id: str,
        title: Optional[str] = None,
        source_type: Optional[str] = None,
        tenant_id: Optional[str] = None,
    ) -> list[str]:
        """
        Delete all vector chunks belonging to a KnowledgeDocument (by pg_doc_id,
        and optionally by deterministic doc_key for legacy chunks).
        """
        deleted_from: list[str] = []
        collections = sorted(set(self.SOURCE_COLLECTION_MAP.values()))
        for coll in collections:
            try:
                if self.vector_store.delete_by_metadata(coll, {"pg_doc_id": doc_id}):
                    deleted_from.append(coll)
            except Exception as exc:
                logger.warning(f"Failed deleting pg_doc_id={doc_id} from '{coll}': {exc}")

        if title and source_type:
            eff_tenant = tenant_id or "default"
            doc_key = hashlib.sha256(f"{eff_tenant}:{source_type}:{title}".encode("utf-8")).hexdigest()[:12]
            target_coll = self.SOURCE_COLLECTION_MAP.get(source_type, "general_docs")
            try:
                if self.vector_store.delete_by_metadata(target_coll, {"doc_key": doc_key}) and target_coll not in deleted_from:
                    deleted_from.append(target_coll)
            except Exception as exc:
                logger.warning(f"Failed deleting doc_key={doc_key} from '{target_coll}': {exc}")

        return deleted_from
