"""
db/models/department.py — Department ORM model.

Represents company departments (e.g. Front Office, F&B, HR).
Employees belong to departments; career paths and surveys may be scoped to one.

Prisma equivalent:
  model Department {
    id          String  @id @default(uuid()) @db.Uuid
    name        String
    description String?
    employees   Employee[]
    careerPaths CareerPath[]
    surveys     Survey[]
  }
"""

import uuid
from typing import Optional, TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.employee import Employee
    from app.db.models.career_path import CareerPath
    from app.db.models.survey import Survey


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text)

    # ── Relationships ──────────────────────────────────────────────────────
    employees: Mapped[list["Employee"]] = relationship(
        "Employee", back_populates="department"
    )
    career_paths: Mapped[list["CareerPath"]] = relationship(
        "CareerPath", back_populates="department"
    )
    surveys: Mapped[list["Survey"]] = relationship(
        "Survey", back_populates="department"
    )

    def __repr__(self) -> str:
        return f"<Department id={self.id} name={self.name!r}>"
