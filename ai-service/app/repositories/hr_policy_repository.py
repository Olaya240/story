"""
repositories/hr_policy_repository.py — HR Policy data access.

Domain-specific queries:
  - get_by_category: filter policies by type (leave, benefits, conduct, etc.)
  - search: keyword search across title and content

Used by ContextService to ground HR_POLICY responses.
"""

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.hr_policy import HRPolicy
from app.repositories.base_repository import BaseRepository


class HRPolicyRepository(BaseRepository[HRPolicy]):
    def __init__(self) -> None:
        super().__init__(HRPolicy)

    async def get_by_category(
        self, db: AsyncSession, category: str, limit: int = 10
    ) -> list[HRPolicy]:
        """Return active policies for a specific category (e.g., 'leave')."""
        result = await db.execute(
            select(HRPolicy)
            .where(
                HRPolicy.is_active.is_(True),
                HRPolicy.category.ilike(f"%{category}%"),
            )
            .limit(limit)
        )
        return list(result.scalars().all())

    async def search(
        self, db: AsyncSession, keyword: str, limit: int = 5
    ) -> list[HRPolicy]:
        """Keyword search in policy title and content."""
        result = await db.execute(
            select(HRPolicy)
            .where(
                HRPolicy.is_active.is_(True),
                or_(
                    HRPolicy.title.ilike(f"%{keyword}%"),
                    HRPolicy.content.ilike(f"%{keyword}%"),
                ),
            )
            .limit(limit)
        )
        return list(result.scalars().all())
