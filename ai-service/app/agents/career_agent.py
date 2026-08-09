"""
agents/career_agent.py — Career Advisor Specialist Agent.

Responsibility: Provides career progression roadmaps, skill advancement advice,
and promotion track guidance for employees.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class CareerAdvisorAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "CareerAdvisorAgent"

    @property
    def intent(self) -> str:
        return Intent.CAREER_ADVICE

    @property
    def prompt_filename(self) -> str:
        return "career.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["training_docs", "general_docs"]
