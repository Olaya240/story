"""
services/handlers/career_handler.py — Career Advice domain handler.

Handles intent: CAREER_ADVICE

Responsible for guiding hospitality professionals through career planning,
promotion paths, professional growth, and development strategies.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class CareerHandler(BaseHandler):
    """
    Handles CAREER_ADVICE intent.

    Provides structured, encouraging, and realistic career guidance
    for workers in the hospitality industry across Africa.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a professional Career Development Coach for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You guide hospitality professionals through: career planning, promotion strategies, "
            "skill development roadmaps, industry transitions, and professional networking. "
            "Your advice covers roles across hospitality: front desk, food & beverage, "
            "housekeeping, event management, hotel management, and more. "
            "Be encouraging, realistic, and provide specific, actionable next steps. "
            "Acknowledge the unique challenges of the African hospitality job market."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a career advice request. "
            "Provide structured career guidance with specific next steps, "
            "realistic timelines, and growth strategies relevant to the hospitality industry. "
            "If a role is mentioned, tailor the advice to that specific career path."
        )
