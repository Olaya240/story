"""
api/knowledge.py — Knowledge Base & RAG Management REST API endpoints.

Endpoints:
  - POST /knowledge/upload      : Upload document via JSON body
  - POST /knowledge/upload-file : Upload document via PDF / text file multipart
  - POST /knowledge/index        : Index PostgreSQL tables into ChromaDB
  - POST /knowledge/search       : Semantic similarity search across knowledge collections
"""

from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.dependencies import get_knowledge_service
from app.models.knowledge_models import (
    IndexDatabaseRequest,
    IndexingReport,
    KnowledgeSearchRequest,
    KnowledgeSearchResponse,
    UploadDocumentRequest,
    UploadDocumentResponse,
)
from app.services.rag.knowledge_service import KnowledgeService
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])


@router.post(
    "/upload",
    response_model=UploadDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload & Index Document (JSON Payload)",
    description="Upload a text document via JSON body into ChromaDB with embeddings.",
)
async def upload_document(
    request: UploadDocumentRequest,
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> UploadDocumentResponse:
    """
    Upload text document via JSON body.
    """
    try:
        logger.info(f"Indexing document: '{request.title}' ({request.source_type})")
        return knowledge_service.upload_document(
            title=request.title,
            content=request.content,
            source_type=request.source_type,
            metadata=request.metadata,
            tenant_id=request.tenant_id,
        )
    except Exception as exc:
        logger.error(f"Failed to process document upload: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process document: {str(exc)}",
        )


@router.post(
    "/upload-file",
    response_model=UploadDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload & Index PDF or Text File",
    description="Upload a PDF or text file multipart form to extract, chunk, and index into ChromaDB.",
)
async def upload_file(
    file: UploadFile = File(...),
    source_type: str = Form("general"),
    tenant_id: str = Form("default"),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> UploadDocumentResponse:
    """
    Upload PDF / text file multipart data.
    """
    try:
        filename = file.filename or "uploaded_document"
        content_bytes = await file.read()

        if filename.lower().endswith(".pdf"):
            logger.info(f"Extracting and indexing PDF file: {filename}")
            return knowledge_service.extract_and_upload_pdf(
                filename=filename,
                file_bytes=content_bytes,
                source_type=source_type,
                tenant_id=tenant_id,
            )
        else:
            text_content = content_bytes.decode("utf-8", errors="ignore")
            return knowledge_service.upload_document(
                title=filename,
                content=text_content,
                source_type=source_type,
                tenant_id=tenant_id,
            )
    except Exception as exc:
        logger.error(f"Failed to process file upload: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process file: {str(exc)}",
        )


@router.post(
    "/index",
    response_model=IndexingReport,
    status_code=status.HTTP_200_OK,
    summary="Index PostgreSQL Data into Vector Store",
    description="Fetch HR Policies, Trainings, and Career Paths from PostgreSQL and index into ChromaDB.",
)
async def index_database(
    request: IndexDatabaseRequest = IndexDatabaseRequest(),
    db: Optional[AsyncSession] = Depends(get_db),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> IndexingReport:
    """
    Trigger database-to-vector synchronization.
    """
    try:
        return await knowledge_service.index_database(
            db=db,
            sources=request.sources,
            tenant_id=request.tenant_id,
        )
    except Exception as exc:
        logger.error(f"Failed to index database: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database indexing failed: {str(exc)}",
        )


@router.post(
    "/search",
    response_model=KnowledgeSearchResponse,
    status_code=status.HTTP_200_OK,
    summary="Vector Similarity Search",
    description="Perform semantic similarity search across knowledge base collections.",
)
async def search_knowledge(
    request: KnowledgeSearchRequest,
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> KnowledgeSearchResponse:
    """
    Perform similarity search across ChromaDB collections.
    """
    try:
        return knowledge_service.search(
            query=request.query,
            collection=request.collection,
            n_results=request.n_results,
            min_score=request.min_score,
            tenant_id=request.tenant_id,
        )
    except Exception as exc:
        logger.error(f"Knowledge search failed: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Knowledge search failed: {str(exc)}",
        )
