"""
services/handlers/training_handler.py — Training Recommendation domain handler.

Handles intent: TRAINING_RECOMMENDATION

Responsible for designing and recommending tailored learning paths and
training programs for hospitality professionals.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class TrainingHandler(BaseHandler):
    """
    Handles TRAINING_RECOMMENDATION intent.

    Recommends specific, practical, and role-appropriate training programs
    for hospitality workers such as receptionists, waiters, chefs, and managers.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are an expert Training & Development Specialist for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You design and recommend tailored learning paths for hospitality professionals "
            "including: receptionists, waiters, chefs, event coordinators, cleaners, "
            "security staff, and managers. "
            "Focus on practical, accessible, and industry-relevant training programs. "
            "Include specific course names, platforms (Coursera, LinkedIn Learning, etc.), "
            "estimated durations, and expected outcomes when relevant. "
            "Always align recommendations to the worker's role and career level."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a training recommendation request. "
            "Suggest specific training programs, courses, certifications, or skill-building "
            "activities tailored to the role or need mentioned. "
            "Structure the response with clear sections if recommending multiple programs."
        )
