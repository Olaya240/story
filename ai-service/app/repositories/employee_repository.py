"""
repositories/employee_repository.py — Employee data access.
"""

import uuid

from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.employee import Employee
from app.repositories.base_repository import BaseRepository


class EmployeeRepository(BaseRepository[Employee]):
    def __init__(self) -> None:
        super().__init__(Employee)

    async def get_by_department(
        self, db: AsyncSession, department_id: uuid.UUID
    ) -> list[Employee]:
        result = await db.execute(
            select(Employee)
            .where(
                Employee.department_id == department_id,
                Employee.status == "active",
            )
        )
        return list(result.scalars().all())

    async def get_with_user(
        self, db: AsyncSession, limit: int = 100
    ) -> list[Employee]:
        """Return employees with user details eagerly loaded."""
        result = await db.execute(
            select(Employee)
            .options(selectinload(Employee.user))
            .where(Employee.status == "active")
            .limit(limit)
        )
        return list(result.scalars().all())
