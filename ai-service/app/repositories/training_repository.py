"""
repositories/training_repository.py — Training data access.

Provides domain-specific queries on top of BaseRepository:
  - get_by_role: trainings for a specific job role
  - search: full-text search by title/description keyword

Used by ContextService to ground TRAINING_RECOMMENDATION responses.
"""

from typing import Optional

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.training import Training
from app.repositories.base_repository import BaseRepository


class TrainingRepository(BaseRepository[Training]):
    def __init__(self) -> None:
        super().__init__(Training)

    async def get_by_role(
        self, db: AsyncSession, role: str, limit: int = 20
    ) -> list[Training]:
        """Return active trainings targeting a specific job role (case-insensitive)."""
        result = await db.execute(
            select(Training)
            .where(
                Training.is_active.is_(True),
                Training.target_role.ilike(f"%{role}%"),
            )
            .limit(limit)
        )
        return list(result.scalars().all())

    async def search(
        self, db: AsyncSession, keyword: str, limit: int = 20
    ) -> list[Training]:
        """Search active trainings by keyword in title or description."""
        result = await db.execute(
            select(Training)
            .where(
                Training.is_active.is_(True),
                or_(
                    Training.title.ilike(f"%{keyword}%"),
                    Training.description.ilike(f"%{keyword}%"),
                ),
            )
            .limit(limit)
        )
        return list(result.scalars().all())
