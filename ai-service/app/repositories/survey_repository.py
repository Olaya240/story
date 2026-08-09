"""
repositories/survey_repository.py — Survey data access.

Domain-specific queries:
  - get_with_responses: eager-load responses for analysis
  - get_active: only active/open surveys

Used by ContextService to ground SURVEY_ANALYSIS responses.
"""

from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.survey import Survey
from app.repositories.base_repository import BaseRepository


class SurveyRepository(BaseRepository[Survey]):
    def __init__(self) -> None:
        super().__init__(Survey)

    async def get_active(self, db: AsyncSession, limit: int = 20) -> list[Survey]:
        """Return all active/open surveys."""
        result = await db.execute(
            select(Survey)
            .where(Survey.status == "active")
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_with_responses(
        self, db: AsyncSession, limit: int = 10
    ) -> list[Survey]:
        """
        Return surveys with their responses eagerly loaded.
        Used for survey analysis — includes all submitted responses.
        """
        result = await db.execute(
            select(Survey)
            .options(selectinload(Survey.responses))
            .where(Survey.status.in_(["active", "closed"]))
            .limit(limit)
        )
        return list(result.scalars().all())
