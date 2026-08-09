"""
db/models/survey.py — Survey and SurveyResponse ORM models.

Two related models:
  Survey         — the survey definition (title, scope, status)
  SurveyResponse — individual responses submitted by employees

The AI uses both when analyzing survey results.

Prisma equivalent:
  model Survey {
    id           String           @id @default(uuid()) @db.Uuid
    title        String
    description  String?
    departmentId String?          @db.Uuid
    status       String           @default("active")
    createdAt    DateTime         @default(now())
    department   Department?      @relation(...)
    responses    SurveyResponse[]
  }

  model SurveyResponse {
    id         String   @id @default(uuid()) @db.Uuid
    surveyId   String   @db.Uuid
    employeeId String?  @db.Uuid
    responses  Json
    score      Float?
    submittedAt DateTime @default(now())
    survey     Survey   @relation(...)
  }
"""

import uuid
from datetime import datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.department import Department


class Survey(Base):
    __tablename__ = "surveys"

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
    status: Mapped[str] = mapped_column(
        String(50), default="active"  # draft | active | closed
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    # ── Relationships ──────────────────────────────────────────────────────
    department: Mapped[Optional["Department"]] = relationship(
        "Department", back_populates="surveys"
    )
    responses: Mapped[list["SurveyResponse"]] = relationship(
        "SurveyResponse", back_populates="survey", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Survey id={self.id} title={self.title!r} status={self.status}>"


class SurveyResponse(Base):
    __tablename__ = "survey_responses"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    survey_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("surveys.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Optional: anonymous responses allowed
    employee_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("employees.id", ondelete="SET NULL"),
        nullable=True,
    )
    # Flexible JSON structure for question→answer pairs
    # e.g. {"q1": "Very satisfied", "q2": 4, "q3": "Good environment"}
    responses: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    score: Mapped[Optional[float]] = mapped_column(Float)  # Computed satisfaction score
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    # ── Relationships ──────────────────────────────────────────────────────
    survey: Mapped["Survey"] = relationship("Survey", back_populates="responses")

    def __repr__(self) -> str:
        return (
            f"<SurveyResponse id={self.id} survey_id={self.survey_id} "
            f"score={self.score}>"
        )
