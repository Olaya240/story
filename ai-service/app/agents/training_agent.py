"""
agents/training_agent.py — Training Recommendation Specialist Agent.

Responsibility: Recommends specialized training courses, workshops, and
skill development modules tailored to employee roles and requests.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class TrainingRecommendationAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "TrainingRecommendationAgent"

    @property
    def intent(self) -> str:
        return Intent.TRAINING_RECOMMENDATION

    @property
    def prompt_filename(self) -> str:
        return "training.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["training_docs", "hr_policies", "general_docs"]
