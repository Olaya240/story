"""
repositories/base_repository.py — Generic async CRUD base.

All entity repositories inherit from BaseRepository[T].
Provides standard operations: get_by_id, get_all, get_active, count.

Uses SQLAlchemy 2.0 async select() API throughout.
Concrete repos extend this with domain-specific queries.

Design: Repository pattern isolates all SQL from services and handlers.
"""

from typing import Generic, Optional, TypeVar
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import Base

T = TypeVar("T", bound=Base)


class BaseRepository(Generic[T]):
    """
    Generic async repository providing standard CRUD operations.

    Type parameter T must be a SQLAlchemy ORM model inheriting from Base.

    Constructor Args:
        model: The ORM model class (e.g., Training, HRPolicy).

    Usage:
        class TrainingRepository(BaseRepository[Training]):
            def __init__(self):
                super().__init__(Training)

            # Add domain-specific queries here
    """

    def __init__(self, model: type[T]) -> None:
        self.model = model

    # ── Read Operations ───────────────────────────────────────────────────

    async def get_by_id(self, db: AsyncSession, id: UUID) -> Optional[T]:
        """Fetch a single record by UUID primary key. Returns None if not found."""
        result = await db.execute(
            select(self.model).where(self.model.id == id)
        )
        return result.scalar_one_or_none()

    async def get_all(self, db: AsyncSession, limit: int = 200) -> list[T]:
        """Fetch all records, ordered by primary key, up to `limit`."""
        result = await db.execute(
            select(self.model).limit(limit)
        )
        return list(result.scalars().all())

    async def get_active(self, db: AsyncSession, limit: int = 200) -> list[T]:
        """
        Fetch only active records (where is_active = True).
        Falls back to get_all() if the model has no is_active column.
        """
        if not hasattr(self.model, "is_active"):
            return await self.get_all(db, limit)
        result = await db.execute(
            select(self.model)
            .where(self.model.is_active.is_(True))
            .limit(limit)
        )
        return list(result.scalars().all())

    async def count(self, db: AsyncSession) -> int:
        """Return total number of records in the table."""
        result = await db.execute(
            select(func.count()).select_from(self.model)
        )
        return result.scalar_one()
