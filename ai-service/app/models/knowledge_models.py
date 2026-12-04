"""
models/knowledge_models.py — Pydantic request/response models for the Knowledge API.

Covers:
  - Document upload (text or PDF)
  - Database indexing trigger
  - Semantic search
  - Indexing reports
"""

from typing import Any, Optional
from pydantic import BaseModel, Field


# ── Upload ────────────────────────────────────────────────────────────────────

class UploadDocumentRequest(BaseModel):
    """Request body for POST /knowledge/upload (text documents)."""
    title: str = Field(..., description="Document title (used in citations)")
    content: str = Field(..., description="Full document text content")
    source_type: str = Field(
        default="general",
        description=(
            "Document category for routing. One of: "
            "hr_policy | handbook | training | career_path | "
            "company_rules | internal_news | general"
        ),
    )
    metadata: dict[str, Any] = Field(
        default_factory=dict,
        description="Optional key-value metadata (author, department, date, etc.)",
    )
    tenant_id: str = Field(
        default="default",
        description="Tenant identifier for future multi-tenant isolation",
    )


class UploadDocumentResponse(BaseModel):
    title: str
    source_type: str
    chunks_indexed: int
    collection: str
    tenant_id: str
    message: str


class DeleteDocumentResponse(BaseModel):
    doc_id: str
    deleted_collections: list[str]
    message: str


# ── Indexing ──────────────────────────────────────────────────────────────────

class IndexDatabaseRequest(BaseModel):
    """Request body for POST /knowledge/index."""
    sources: list[str] = Field(
        default_factory=list,
        description=(
            "Which PostgreSQL sources to index. Empty = all. "
            "Options: hr_policies | trainings | career_paths | employees | departments"
        ),
    )
    tenant_id: str = Field(default="default")


class IndexingReport(BaseModel):
    indexed_by_source: dict[str, int] = Field(
        description="Number of chunks indexed per source"
    )
    total_chunks: int
    duration_seconds: float
    tenant_id: str
    message: str


# ── Search ────────────────────────────────────────────────────────────────────

class KnowledgeSearchRequest(BaseModel):
    """Request body for POST /knowledge/search."""
    query: str = Field(..., description="Natural language search query")
    collection: str = Field(
        default="all",
        description="Which collection to search. 'all' searches across all collections.",
    )
    n_results: int = Field(default=5, ge=1, le=20)
    min_score: float = Field(
        default=0.3,
        ge=0.0,
        le=1.0,
        description="Minimum similarity score threshold (0.0–1.0)",
    )
    tenant_id: str = Field(default="default")


class RetrievedChunkResponse(BaseModel):
    text: str
    title: str
    source_type: str
    collection: str
    score: float
    metadata: dict[str, Any]


class KnowledgeSearchResponse(BaseModel):
    query: str
    results: list[RetrievedChunkResponse]
    total: int
    collections_searched: list[str]
