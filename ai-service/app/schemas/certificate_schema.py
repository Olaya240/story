"""
schemas/certificate_schema.py — Pydantic schema for Certificate records.
"""

import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class CertificateSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    employee_id: uuid.UUID
    training_id: Optional[uuid.UUID] = None
    title: str
    issued_date: datetime
    expiry_date: Optional[datetime] = None
    issued_by: Optional[str] = None
    certificate_number: Optional[str] = None
