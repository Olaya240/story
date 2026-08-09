"""
agents/general_agent.py — General Assistance Agent.

Responsibility: Handles general workspace chat inquiries and acts as a fallback agent.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class GeneralAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "GeneralAgent"

    @property
    def intent(self) -> str:
        return Intent.GENERAL_CHAT

    @property
    def prompt_filename(self) -> str:
        return "general.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["hr_policies", "training_docs", "general_docs"]
