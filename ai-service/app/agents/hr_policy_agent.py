"""
agents/hr_policy_agent.py — HR Policy Specialist Agent.

Responsibility: Handles employee inquiries regarding company HR policies,
leave allowances, workplace conduct, safety, and benefits.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class HRPolicyAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "HRPolicyAgent"

    @property
    def intent(self) -> str:
        return Intent.HR_POLICY

    @property
    def prompt_filename(self) -> str:
        return "hr_policy.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["hr_policies"]

    @property
    def requires_grounding(self) -> bool:
        return True
