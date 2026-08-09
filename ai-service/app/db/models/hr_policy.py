"""
db/models/hr_policy.py — HRPolicy ORM model.

Stores company HR policies (leave, conduct, benefits, safety, etc.).
The AI retrieves and summarizes these when employees ask policy questions.

Prisma equivalent:
  model HrPolicy {
    id            String   @id @default(uuid()) @db.Uuid
    title         String
    category      String?
    content       String
    effectiveDate DateTime?
    isActive      Boolean  @default(true)
    version       String   @default("1.0")
    createdAt     DateTime @default(now())
    updatedAt     DateTime @updatedAt
  }
"""

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class HRPolicy(Base):
    __tablename__ = "hr_policies"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    category: Mapped[Optional[str]] = mapped_column(
        String(100), index=True
        # leave | conduct | benefits | safety | attendance | travel | etc.
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    effective_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[str] = mapped_column(String(20), default="1.0")
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    def __repr__(self) -> str:
        return (
            f"<HRPolicy id={self.id} title={self.title!r} "
            f"category={self.category} version={self.version}>"
        )
