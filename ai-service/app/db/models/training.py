"""
db/models/training.py — Training ORM model.

Represents training programs available to employees.
Linked to certificates (employees who completed the training).
The AI uses training records as ground-truth context when recommending training.

Prisma equivalent:
  model Training {
    id           String   @id @default(uuid()) @db.Uuid
    title        String
    description  String?
    durationHours Int?
    targetRole   String?
    level        String?
    provider     String?
    isActive     Boolean  @default(true)
    createdAt    DateTime @default(now())
    certificates Certificate[]
  }
"""

import uuid
from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.certificate import Certificate


class Training(Base):
    __tablename__ = "trainings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text)
    duration_hours: Mapped[Optional[int]] = mapped_column(Integer)
    target_role: Mapped[Optional[str]] = mapped_column(
        String(100), index=True  # receptionist, waiter, chef, manager, etc.
    )
    level: Mapped[Optional[str]] = mapped_column(
        String(50)  # beginner | intermediate | advanced
    )
    provider: Mapped[Optional[str]] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    # ── Relationships ──────────────────────────────────────────────────────
    certificates: Mapped[list["Certificate"]] = relationship(
        "Certificate", back_populates="training"
    )

    def __repr__(self) -> str:
        return (
            f"<Training id={self.id} title={self.title!r} "
            f"role={self.target_role} level={self.level}>"
        )
