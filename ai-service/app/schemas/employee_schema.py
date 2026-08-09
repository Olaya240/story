"""
schemas/employee_schema.py — Pydantic schema for Employee records.
"""

import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class EmployeeSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    department_id: Optional[uuid.UUID] = None
    job_title: Optional[str] = None
    employment_type: str = "full_time"
    start_date: Optional[datetime] = None
    status: str = "active"
