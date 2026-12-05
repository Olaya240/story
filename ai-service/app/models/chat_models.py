"""
models/chat_models.py — Pydantic models for chat API request and response.

These are the data contracts for the /chat endpoint.
All fields are strictly typed and validated by Pydantic v2.
"""

from enum import Enum
from pydantic import BaseModel, Field


# ── Intent Enum ───────────────────────────────────────────────────────────────

class Intent(str, Enum):
    """
    Domain-specific intents supported by the Story Connect AI.

    Each intent maps to a dedicated handler in IntentRouter,
    giving the model the right context for each query type.
    Extend this enum to add new intents without touching other layers.
    """
    HR_POLICY               = "HR_POLICY"
    TRAINING_RECOMMENDATION = "TRAINING_RECOMMENDATION"
    CAREER_ADVICE           = "CAREER_ADVICE"
    SURVEY_ANALYSIS         = "SURVEY_ANALYSIS"
    PDF_SUMMARY             = "PDF_SUMMARY"
    RECOGNITION             = "RECOGNITION"
    ANNOUNCEMENT            = "ANNOUNCEMENT"
    GENERAL_CHAT            = "GENERAL_CHAT"


# ── Request / Response Models ─────────────────────────────────────────────────

class ChatRequest(BaseModel):
    """
    Incoming request payload for POST /chat.
    """
    message: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="The user's message or question.",
    )
    conversation_id: str | None = Field(default=None, description="Existing conversation owned by the authenticated user.")

    model_config = {
        "json_schema_extra": {
            "example": {
                "message": "Recommend training for a receptionist."
                ,"conversation_id": None
            }
        }
    }


class ChatResponse(BaseModel):
    """
    Response payload from POST /chat.

    Contains:
      - intent:     The classified intent label (e.g., TRAINING_RECOMMENDATION)
      - confidence: A 0.0–1.0 score reflecting classifier certainty
      - answer:     The AI-generated response from Mistral via Ollama
    """
    intent: str = Field(
        ...,
        description="The detected intent of the message (e.g., TRAINING_RECOMMENDATION).",
    )
    confidence: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Classifier confidence score between 0.0 and 1.0.",
    )
    answer: str = Field(..., description="The AI-generated response.")

    model_config = {
        "json_schema_extra": {
            "example": {
                "intent": "TRAINING_RECOMMENDATION",
                "confidence": 0.94,
                "answer": "For a receptionist role, I recommend starting with customer service fundamentals..."
            }
        }
    }


class HealthResponse(BaseModel):
    """
    Response payload for GET / (health check).
    """
    service: str = Field(..., description="Name of the service.")
    status: str = Field(..., description="Current status of the service.")

    model_config = {
        "json_schema_extra": {
            "example": {
                "service": "Story Connect AI",
                "status": "running"
            }
        }
    }
