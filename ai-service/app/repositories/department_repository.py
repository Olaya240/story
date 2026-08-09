"""
repositories/department_repository.py — Department data access.
"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.department import Department
from app.repositories.base_repository import BaseRepository


class DepartmentRepository(BaseRepository[Department]):
    def __init__(self) -> None:
        super().__init__(Department)

    async def get_by_name(self, db: AsyncSession, name: str) -> Department | None:
        result = await db.execute(
            select(Department).where(Department.name.ilike(f"%{name}%"))
        )
        return result.scalar_one_or_none()
