"""
db/database.py — Async database engine, session factory, and FastAPI dependency.

Handles:
  - Creating the async SQLAlchemy engine from DATABASE_URL
  - Providing per-request AsyncSession via get_db() FastAPI dependency
  - Verifying the configured SQLAlchemy schema at startup without DDL
  - Graceful degradation when DATABASE_URL is not configured

URL format required:
  postgresql+asyncpg://user:password@host:5432/dbname

The module auto-converts plain postgresql:// and postgres:// to
postgresql+asyncpg:// so the .env can use the standard format.

Schema ownership:
  The Node service uses Prisma's application schema. This service has a
  separate legacy SQLAlchemy table set (snake_case names) for its repositories.
  Alembic migrations in ai-service/migrations own that schema. Provision it
  explicitly with ``python -m alembic -c alembic.ini upgrade head`` before
  enabling DB mode; normal application startup validates tables without DDL.
"""

import asyncio
from typing import AsyncGenerator, Optional

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy import inspect

from app.config import get_settings
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()

# Module-level singletons — initialized lazily on first request
_engine: Optional[AsyncEngine] = None
_session_factory: Optional[async_sessionmaker[AsyncSession]] = None


from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


def _normalize_url(url: str) -> tuple[str, bool]:
    """
    Convert a standard PostgreSQL URL to the asyncpg format and strip
    Prisma-specific query parameters (e.g. pgbouncer=true) that asyncpg rejects.

    Returns:
        (normalized_url, uses_pgbouncer)
    """
    for prefix in ("postgresql://", "postgres://"):
        if url.startswith(prefix):
            url = url.replace(prefix, "postgresql+asyncpg://", 1)
            break

    parts = urlsplit(url)
    query_items = parse_qsl(parts.query, keep_blank_values=True)
    uses_pgbouncer = any(k.lower() == "pgbouncer" and v.lower() == "true" for k, v in query_items)
    filtered_query = [(k, v) for k, v in query_items if k.lower() != "pgbouncer"]
    clean_url = urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(filtered_query), parts.fragment))
    return clean_url, uses_pgbouncer


def _ensure_engine() -> tuple[Optional[AsyncEngine], Optional[async_sessionmaker[AsyncSession]]]:
    """
    Lazily initialize the async engine and session factory.
    Returns (None, None) if DATABASE_URL is not configured.
    """
    global _engine, _session_factory

    if _engine is not None:
        return _engine, _session_factory

    if not settings.database_url:
        logger.warning(
            "DATABASE_URL is not set — the AI service will run without database context. "
            "Set DATABASE_URL in .env to enable PostgreSQL integration."
        )
        return None, None

    db_url, uses_pgbouncer = _normalize_url(settings.database_url)
    logger.info(f"Connecting to PostgreSQL at: {db_url.split('@')[-1]}")  # hide credentials

    connect_args = {"statement_cache_size": 0} if uses_pgbouncer else {}
    _engine = create_async_engine(
        db_url,
        echo=settings.debug,       # Log SQL in debug mode
        pool_pre_ping=True,         # Verify connections before use
        pool_size=5,                # Base connection pool size
        max_overflow=10,            # Extra connections under load
        pool_recycle=3600,          # Recycle connections every hour
        connect_args=connect_args,
    )
    _session_factory = async_sessionmaker(
        _engine,
        class_=AsyncSession,
        expire_on_commit=False,     # Don't expire objects after commit
    )
    logger.info("Database engine initialized.")
    return _engine, _session_factory


# ── FastAPI Dependency ────────────────────────────────────────────────────────

async def get_db() -> AsyncGenerator[Optional[AsyncSession], None]:
    """
    FastAPI dependency that yields a per-request database session.

    Usage in route handlers:
        from fastapi import Depends
        from app.db.database import get_db

        @router.post("/chat")
        async def my_route(db: AsyncSession = Depends(get_db)):
            ...

    Yields None if DATABASE_URL is not configured (AI runs without DB context).
    The session is automatically committed on success or rolled back on error.
    """
    _, factory = _ensure_engine()

    if factory is None:
        yield None
        return

    async with factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def validate_db_schema() -> None:
    """Verify the configured AI-service schema without creating or changing it."""
    engine, _ = _ensure_engine()
    if engine is None:
        return

    from app.db.base import Base
    from app.db import models as _  # noqa: F401 — registers the required models

    async with engine.connect() as conn:
        existing = await conn.run_sync(
            lambda sync_conn: set(inspect(sync_conn).get_table_names(schema="public"))
        )

    required = set(Base.metadata.tables)
    missing = sorted(required - existing)
    prisma_auth_tables = {"User", "Conversation", "ChatMessage"}
    if missing:
        if prisma_auth_tables.issubset(existing):
            logger.warning(
                "Prisma core tables detected; legacy AI-service tables are absent (%s).",
                ", ".join(missing),
            )
            return
        raise RuntimeError(
            "AI service database schema is incomplete; apply the service's schema "
            f"provisioning before startup. Missing tables: {', '.join(missing)}"
        )


# ── Schema Validation and Lifecycle Hooks ────────────────────────────────────

async def close_db() -> None:
    """
    Dispose the engine connection pool.
    Called during application shutdown (lifespan).
    """
    global _engine
    if _engine:
        await _engine.dispose()
        _engine = None
        logger.info("Database connection pool closed.")
