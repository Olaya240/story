"""
repositories/certificate_repository.py — Certificate data access.

Domain-specific queries:
  - get_by_employee: all certs for one employee
  - get_recent: most recently issued certificates (for recognition)

Used by ContextService to ground RECOGNITION responses.
"""

import uuid

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.certificate import Certificate
from app.repositories.base_repository import BaseRepository


class CertificateRepository(BaseRepository[Certificate]):
    def __init__(self) -> None:
        super().__init__(Certificate)

    async def get_by_employee(
        self, db: AsyncSession, employee_id: uuid.UUID
    ) -> list[Certificate]:
        """Return all certificates issued to a specific employee."""
        result = await db.execute(
            select(Certificate)
            .where(Certificate.employee_id == employee_id)
            .order_by(desc(Certificate.issued_date))
        )
        return list(result.scalars().all())

    async def get_recent(
        self, db: AsyncSession, limit: int = 10
    ) -> list[Certificate]:
        """Return the most recently issued certificates (for recognition context)."""
        result = await db.execute(
            select(Certificate)
            .order_by(desc(Certificate.issued_date))
            .limit(limit)
        )
        return list(result.scalars().all())
