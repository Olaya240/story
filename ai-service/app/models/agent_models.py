"""
models/agent_models.py — Structured response models for Multi-Agent execution.

Every specialized agent returns an AgentResponse containing:
  - agent: Name of the executed agent (e.g. "CareerAdvisorAgent")
  - intent: Intent enum string (e.g. "CAREER_ADVICE")
  - confidence: Intent classification confidence score (0.0 – 1.0)
  - sources: List of retrieved knowledge sources & citations
  - answer: The final AI-generated answer string
"""

from typing import Any, Optional
from pydantic import BaseModel, Field


class SourceCitation(BaseModel):
    """Citation metadata for knowledge chunks referenced by the agent."""
    title: str = Field(..., description="Document or record title")
    source_type: str = Field(..., description="Category (hr_policy, training, pdf, db, etc.)")
    score: float = Field(default=0.0, description="Similarity or relevance score")
    collection: Optional[str] = Field(default=None, description="Vector store collection name")
    metadata: dict[str, Any] = Field(default_factory=dict, description="Additional context metadata")


class AgentResponse(BaseModel):
    """Standardized structured output returned by every specialized AI Agent."""
    agent: str = Field(..., description="Identifier name of the agent (e.g., HRPolicyAgent)")
    intent: str = Field(..., description="Classified intent code")
    confidence: float = Field(..., description="Classifier confidence score (0.0 to 1.0)")
    sources: list[SourceCitation] = Field(default_factory=list, description="Knowledge sources used in answer generation")
    answer: str = Field(..., description="Grounded AI response content")
    conversation_id: Optional[str] = Field(default=None, description="Persisted conversation identifier")
