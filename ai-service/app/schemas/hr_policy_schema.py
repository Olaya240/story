"""
schemas/hr_policy_schema.py — Pydantic schema for HRPolicy records.
"""

import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class HRPolicySchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    category: Optional[str] = None
    content: str
    effective_date: Optional[datetime] = None
    is_active: bool = True
    version: str = "1.0"


class HRPolicyListSchema(BaseModel):
    items: list[HRPolicySchema]
    total: int
