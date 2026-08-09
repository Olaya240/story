"""
schemas/survey_schema.py — Pydantic schemas for Survey and SurveyResponse.
"""

import uuid
from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, ConfigDict


class SurveyResponseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    survey_id: uuid.UUID
    employee_id: Optional[uuid.UUID] = None
    responses: dict[str, Any]
    score: Optional[float] = None
    submitted_at: datetime


class SurveySchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: Optional[str] = None
    department_id: Optional[uuid.UUID] = None
    status: str = "active"
    created_at: datetime
    responses: list[SurveyResponseSchema] = []
