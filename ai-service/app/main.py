"""
main.py — FastAPI application entry point.

This is the root of the Story Connect AI microservice.

Responsibilities:
  - Initialize the FastAPI app with metadata
  - Register middleware (CORS)
  - Register API routers
  - Define the health-check endpoint (GET /)
  - Handle application lifespan (startup / shutdown)
  - Serve as the Uvicorn entry point
"""

import uvicorn
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.chat import router as chat_router
from app.api.knowledge import router as knowledge_router
from app.config import get_settings
from app.db.database import close_db, init_db
from app.models.chat_models import HealthResponse
from app.utils.logger import setup_logger

# ── Bootstrap ─────────────────────────────────────────────────────────────────
logger = setup_logger(__name__)
settings = get_settings()


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator:
    """
    Application lifespan context manager.

    Startup: Initialize DB tables, log configuration.
    Shutdown: Dispose DB connection pool, log goodbye.
    """
    # ── Startup ───────────────────────────────────────────────────────────────
    logger.info("=" * 60)
    logger.info(f"  [START]  {settings.app_name} v{settings.app_version} starting up")
    logger.info(f"  [AI]     Ollama endpoint : {settings.ollama_base_url}")
    logger.info(f"  [MODEL]  Model           : {settings.ollama_model}")
    logger.info(f"  [DB]     Database URL    : {'configured' if settings.database_url else 'NOT SET (AI-only mode)'}")
    logger.info(f"  [DEBUG]  Debug mode      : {settings.debug}")
    logger.info("=" * 60)

    # Initialize PostgreSQL (create tables if not exist)
    # Safe to call when DATABASE_URL is not set — logs a warning and skips.
    await init_db()

    yield  # Application runs here

    # ── Shutdown ──────────────────────────────────────────────────────────────
    await close_db()
    logger.info(f"[STOP] {settings.app_name} shut down cleanly.")


# ── FastAPI App ───────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Production-ready AI microservice for **Story Connect**.\n\n"
        "Powered by **Mistral** (Ollama) + **PostgreSQL** (SQLAlchemy async). "
        "Handles intent classification, DB-grounded context retrieval (RAG), "
        "and natural language responses for HR, training, career, and survey queries."
    ),
    docs_url="/docs",       # Swagger UI
    redoc_url="/redoc",     # ReDoc UI
    lifespan=lifespan,
)


# ── Middleware ────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    # TODO: Restrict allow_origins to your frontend domain in production
    # e.g., allow_origins=["https://storyconnect.app"]
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routers ───────────────────────────────────────────────────────────────────

app.include_router(chat_router, tags=["Chat"])
app.include_router(knowledge_router)


# ── Health Check ──────────────────────────────────────────────────────────────

@app.get(
    "/",
    response_model=HealthResponse,
    summary="Health Check",
    tags=["Health"],
    description="Returns the service name and running status. Used by load balancers and monitoring tools.",
)
async def root() -> HealthResponse:
    """
    Simple health-check endpoint.

    Returns:
        HealthResponse with service name and 'running' status.
    """
    return HealthResponse(service="Story Connect AI", status="running")


# ── Dev Entry Point ───────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="debug" if settings.debug else "info",
    )
