"""
agents/recognition_agent.py — Recognition Generator Specialist Agent.

Responsibility: Crafts peer kudos, achievement celebrations, and formal recognition
notes for employee milestones.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class RecognitionGeneratorAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "RecognitionGeneratorAgent"

    @property
    def intent(self) -> str:
        return Intent.RECOGNITION

    @property
    def prompt_filename(self) -> str:
        return "recognition.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["general_docs"]
