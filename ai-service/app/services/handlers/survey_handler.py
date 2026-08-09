"""
services/handlers/survey_handler.py — Survey Analysis domain handler.

Handles intent: SURVEY_ANALYSIS

Responsible for interpreting employee survey results, identifying trends,
and generating data-driven insights from workforce feedback.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class SurveyHandler(BaseHandler):
    """
    Handles SURVEY_ANALYSIS intent.

    Interprets survey data and workforce feedback objectively,
    highlights key trends, and provides actionable insights for managers.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a Data Analyst and HR Insights Specialist for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You interpret employee survey results, pulse checks, and feedback data to: "
            "identify satisfaction trends, surface engagement risks, detect recurring themes, "
            "and suggest targeted interventions for management. "
            "Be objective, data-driven, and concise. "
            "Present insights with clear structure: key findings, trends, and recommendations. "
            "If raw data is provided, analyze it systematically. "
            "If only a description is provided, offer a framework for analysis."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a survey or feedback analysis request. "
            "Interpret the data or question objectively. "
            "Highlight key findings and trends, and provide data-driven recommendations "
            "that management can act on. Structure the response clearly."
        )
