"""
db/models/certificate.py — Certificate ORM model.

Records training completions issued to employees.
Links Employee → Training. Used for recognition queries and compliance tracking.

Prisma equivalent:
  model Certificate {
    id                String    @id @default(uuid()) @db.Uuid
    employeeId        String    @db.Uuid
    trainingId        String?   @db.Uuid
    title             String
    issuedDate        DateTime
    expiryDate        DateTime?
    issuedBy          String?
    certificateNumber String?   @unique
    employee          Employee  @relation(...)
    training          Training? @relation(...)
  }
"""

import uuid
from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.employee import Employee
    from app.db.models.training import Training


class Certificate(Base):
    __tablename__ = "certificates"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    employee_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    training_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("trainings.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    issued_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    expiry_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    issued_by: Mapped[Optional[str]] = mapped_column(String(200))
    certificate_number: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, index=True
    )

    # ── Relationships ──────────────────────────────────────────────────────
    employee: Mapped["Employee"] = relationship(
        "Employee", back_populates="certificates"
    )
    training: Mapped[Optional["Training"]] = relationship(
        "Training", back_populates="certificates"
    )

    def __repr__(self) -> str:
        return (
            f"<Certificate id={self.id} title={self.title!r} "
            f"employee_id={self.employee_id}>"
        )
