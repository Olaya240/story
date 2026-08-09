"""
schemas/career_path_schema.py — Pydantic schema for CareerPath records.
"""

import uuid
from typing import Optional, Any
from pydantic import BaseModel, ConfigDict


class CareerPathSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: Optional[str] = None
    department_id: Optional[uuid.UUID] = None
    steps: Optional[list[Any]] = None        # JSON list of progression steps
    required_skills: Optional[list[str]] = None
    is_active: bool = True


class CareerPathListSchema(BaseModel):
    items: list[CareerPathSchema]
    total: int
