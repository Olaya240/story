"""
agents/survey_agent.py — Survey Analytics Specialist Agent.

Responsibility: Analyzes employee engagement survey metrics, feedback scores,
and satisfaction trends to deliver workplace actionable insights.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class SurveyAnalyticsAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "SurveyAnalyticsAgent"

    @property
    def intent(self) -> str:
        return Intent.SURVEY_ANALYSIS

    @property
    def prompt_filename(self) -> str:
        return "survey.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["general_docs"]
