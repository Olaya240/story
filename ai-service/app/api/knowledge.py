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
from app.utils.security import AuthUser, get_current_user, require_roles
from app.utils.security import tenant_scope

logger = setup_logger(__name__)
router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])


@router.post(
    "/upload",
    response_model=UploadDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload & Index Document (JSON Payload)",
    description="Upload a text document via JSON body into ChromaDB with embeddings. Requires ADMINISTRATOR or HR_MANAGER role.",
    responses={
        201: {"description": "Document successfully indexed"},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
        403: {"description": "Forbidden: Insufficient role permissions"},
    },
)
async def upload_document(
    request: UploadDocumentRequest,
    current_user: AuthUser = Depends(require_roles("ADMINISTRATOR", "HR_MANAGER")),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> UploadDocumentResponse:
    """
    Upload text document via JSON body. Requires ADMINISTRATOR or HR_MANAGER.
    """
    try:
        logger.info(f"Indexing document: '{request.title}' by user={current_user.user_id} role={current_user.role}")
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
    description="Upload a PDF or text file multipart form to extract, chunk, and index into ChromaDB. Requires ADMINISTRATOR or HR_MANAGER role.",
    responses={
        201: {"description": "File successfully indexed"},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
        403: {"description": "Forbidden: Insufficient role permissions"},
    },
)
async def upload_file(
    file: UploadFile = File(...),
    source_type: str = Form("general"),
    tenant_id: str = Form("default"),
    current_user: AuthUser = Depends(require_roles("ADMINISTRATOR", "HR_MANAGER")),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> UploadDocumentResponse:
    """
    Upload PDF / text file multipart data. Requires ADMINISTRATOR or HR_MANAGER.
    """
    try:
        filename = file.filename or "uploaded_document"
        content_bytes = await file.read()
        logger.info(f"Indexing file '{filename}' by user={current_user.user_id} role={current_user.role}")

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
    description="Fetch HR Policies, Trainings, and Career Paths from PostgreSQL and index into ChromaDB. Requires ADMINISTRATOR role.",
    responses={
        200: {"description": "Database successfully indexed"},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
        403: {"description": "Forbidden: Only ADMINISTRATOR can re-index database"},
    },
)
async def index_database(
    request: IndexDatabaseRequest = IndexDatabaseRequest(),
    current_user: AuthUser = Depends(require_roles("ADMINISTRATOR")),
    db: Optional[AsyncSession] = Depends(get_db),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> IndexingReport:
    """
    Trigger database-to-vector synchronization. Requires ADMINISTRATOR role.
    """
    try:
        logger.info(f"Triggering database indexing by user={current_user.user_id} role={current_user.role}")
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
    description="Perform semantic similarity search across knowledge base collections. Requires valid JWT authentication.",
    responses={
        200: {"description": "Search results returned"},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
    },
)
async def search_knowledge(
    request: KnowledgeSearchRequest,
    current_user: AuthUser = Depends(get_current_user),
    db: Optional[AsyncSession] = Depends(get_db),
    knowledge_service: KnowledgeService = Depends(get_knowledge_service),
) -> KnowledgeSearchResponse:
    """
    Perform similarity search across ChromaDB collections. Requires authenticated user.
    """
    try:
        logger.info(f"Knowledge search query='{request.query[:30]}...' user={current_user.user_id}")
        return knowledge_service.search(
            query=request.query,
            collection=request.collection,
            n_results=request.n_results,
            min_score=request.min_score,
            tenant_ids=await tenant_scope(current_user, db),
        )
    except Exception as exc:
        logger.error(f"Knowledge search failed: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Knowledge search failed: {str(exc)}",
        )
