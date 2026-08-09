"""
db/models/career_path.py — CareerPath ORM model.

Defines structured career progression tracks within the company.
Scoped to a department. Steps are stored as JSON (list of progression stages).

Prisma equivalent:
  model CareerPath {
    id             String     @id @default(uuid()) @db.Uuid
    title          String
    description    String?
    departmentId   String?    @db.Uuid
    steps          Json?
    requiredSkills String[]
    isActive       Boolean    @default(true)
    department     Department? @relation(fields: [departmentId], references: [id])
  }
"""

import uuid
from typing import Optional, TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.department import Department


class CareerPath(Base):
    __tablename__ = "career_paths"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text)
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    # JSON list of steps, e.g.:
    # [{"step": 1, "title": "Receptionist", "months": 6},
    #  {"step": 2, "title": "Senior Receptionist", "months": 12}]
    steps: Mapped[Optional[list]] = mapped_column(JSON)
    # PostgreSQL native string array for required skills
    required_skills: Mapped[Optional[list[str]]] = mapped_column(ARRAY(String))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # ── Relationships ──────────────────────────────────────────────────────
    department: Mapped[Optional["Department"]] = relationship(
        "Department", back_populates="career_paths"
    )

    def __repr__(self) -> str:
        return f"<CareerPath id={self.id} title={self.title!r}>"
