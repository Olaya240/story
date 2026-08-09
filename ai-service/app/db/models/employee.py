"""
db/models/employee.py — Employee ORM model.

Extends User with employment-specific data: department, job title, status.
One Employee → one User (FK). One Employee → many Certificates.

Prisma equivalent:
  model Employee {
    id             String     @id @default(uuid()) @db.Uuid
    userId         String     @unique @db.Uuid
    departmentId   String?    @db.Uuid
    jobTitle       String?
    employmentType String     @default("full_time")
    startDate      DateTime?
    status         String     @default("active")
    user           User       @relation(fields: [userId], references: [id])
    department     Department? @relation(fields: [departmentId], references: [id])
    certificates   Certificate[]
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
    from app.db.models.user import User
    from app.db.models.department import Department
    from app.db.models.certificate import Certificate


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    job_title: Mapped[Optional[str]] = mapped_column(String(150))
    employment_type: Mapped[str] = mapped_column(
        String(50), default="full_time"  # full_time | part_time | freelance | contract
    )
    start_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    status: Mapped[str] = mapped_column(
        String(50), default="active"  # active | on_leave | terminated
    )

    # ── Relationships ──────────────────────────────────────────────────────
    user: Mapped["User"] = relationship("User", back_populates="employee")
    department: Mapped[Optional["Department"]] = relationship(
        "Department", back_populates="employees"
    )
    certificates: Mapped[list["Certificate"]] = relationship(
        "Certificate", back_populates="employee"
    )

    def __repr__(self) -> str:
        return (
            f"<Employee id={self.id} job_title={self.job_title!r} "
            f"status={self.status}>"
        )
