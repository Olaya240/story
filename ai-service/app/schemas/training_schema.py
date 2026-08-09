"""
schemas/training_schema.py — Pydantic schema for Training records.

Read-only schema used to:
  1. Serialize ORM → dict for the ContextService formatter
  2. Future REST endpoints that return training data

model_config from_attributes=True enables ORM mode (orm_mode in Pydantic v1).
"""

import uuid
from typing import Optional
from pydantic import BaseModel, ConfigDict


class TrainingSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: Optional[str] = None
    duration_hours: Optional[int] = None
    target_role: Optional[str] = None
    level: Optional[str] = None
    provider: Optional[str] = None
    is_active: bool = True


class TrainingListSchema(BaseModel):
    """Wrapper for a paginated list of trainings."""
    items: list[TrainingSchema]
    total: int
