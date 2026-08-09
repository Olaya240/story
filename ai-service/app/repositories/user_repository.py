"""
repositories/user_repository.py — User data access.
"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.user import User
from app.repositories.base_repository import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self) -> None:
        super().__init__(User)

    async def get_by_email(self, db: AsyncSession, email: str) -> User | None:
        result = await db.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()

    async def get_active_users(self, db: AsyncSession, limit: int = 100) -> list[User]:
        result = await db.execute(
            select(User).where(User.is_active.is_(True)).limit(limit)
        )
        return list(result.scalars().all())
