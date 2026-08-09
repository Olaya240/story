"""
repositories/career_path_repository.py — CareerPath data access.

Domain-specific queries:
  - get_by_department: paths scoped to a department UUID
  - search: keyword search in title/description

Used by ContextService to ground CAREER_ADVICE responses.
"""

import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.career_path import CareerPath
from app.repositories.base_repository import BaseRepository


class CareerPathRepository(BaseRepository[CareerPath]):
    def __init__(self) -> None:
        super().__init__(CareerPath)

    async def get_by_department(
        self, db: AsyncSession, department_id: uuid.UUID
    ) -> list[CareerPath]:
        """Return active career paths for a specific department."""
        result = await db.execute(
            select(CareerPath)
            .where(
                CareerPath.is_active.is_(True),
                CareerPath.department_id == department_id,
            )
        )
        return list(result.scalars().all())

    async def search(
        self, db: AsyncSession, keyword: str, limit: int = 10
    ) -> list[CareerPath]:
        """Keyword search in career path titles and descriptions."""
        result = await db.execute(
            select(CareerPath)
            .where(
                CareerPath.is_active.is_(True),
                CareerPath.title.ilike(f"%{keyword}%"),
            )
            .limit(limit)
        )
        return list(result.scalars().all())
