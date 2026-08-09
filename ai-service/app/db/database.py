"""
db/database.py — Async database engine, session factory, and FastAPI dependency.

Handles:
  - Creating the async SQLAlchemy engine from DATABASE_URL
  - Providing per-request AsyncSession via get_db() FastAPI dependency
  - Auto-creating tables in development (init_db)
  - Graceful degradation when DATABASE_URL is not configured

URL format required:
  postgresql+asyncpg://user:password@host:5432/dbname

The module auto-converts plain postgresql:// and postgres:// to
postgresql+asyncpg:// so the .env can use the standard format.

Prisma/Node.js compatibility:
  This Python service and a future Prisma-based Node.js service can share
  the same PostgreSQL database. Tables created here follow the same naming
  conventions Prisma uses by default (snake_case columns, plural table names).
  When adding Prisma later, point it at the same DATABASE_URL and run
  `prisma db pull` to introspect the existing schema.
"""

import asyncio
from typing import AsyncGenerator, Optional

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.config import get_settings
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()

# Module-level singletons — initialized lazily on first request
_engine: Optional[AsyncEngine] = None
_session_factory: Optional[async_sessionmaker[AsyncSession]] = None


def _normalize_url(url: str) -> str:
    """
    Convert a standard PostgreSQL URL to the asyncpg format.

    SQLAlchemy async requires the postgresql+asyncpg:// scheme.
    This helper normalizes both postgres:// and postgresql:// forms.
    """
    for prefix in ("postgresql://", "postgres://"):
        if url.startswith(prefix):
            return url.replace(prefix, "postgresql+asyncpg://", 1)
    return url  # already in correct format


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

    db_url = _normalize_url(settings.database_url)
    logger.info(f"Connecting to PostgreSQL at: {db_url.split('@')[-1]}")  # hide credentials

    _engine = create_async_engine(
        db_url,
        echo=settings.debug,       # Log SQL in debug mode
        pool_pre_ping=True,         # Verify connections before use
        pool_size=5,                # Base connection pool size
        max_overflow=10,            # Extra connections under load
        pool_recycle=3600,          # Recycle connections every hour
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


# ── Lifecycle Hooks ───────────────────────────────────────────────────────────

async def init_db() -> None:
    """
    Create all tables that don't yet exist in the database.

    Called during application startup (lifespan). In production,
    use Alembic migrations instead:
        alembic upgrade head

    This function is safe to call even if DATABASE_URL is not set.
    """
    engine, _ = _ensure_engine()
    if engine is None:
        logger.warning("Skipping DB table creation — DATABASE_URL not configured.")
        return

    # Import here to ensure all models are registered on Base.metadata
    from app.db.base import Base
    from app.db import models as _  # noqa: F401 — registers all models

    logger.info("Running database table initialization...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables are ready.")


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
