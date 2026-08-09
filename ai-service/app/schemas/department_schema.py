"""
schemas/department_schema.py — Pydantic schema for Department records.
"""

import uuid
from typing import Optional
from pydantic import BaseModel, ConfigDict


class DepartmentSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: Optional[str] = None
