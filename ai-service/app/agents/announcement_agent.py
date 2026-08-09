"""
agents/announcement_agent.py — Internal Announcement Specialist Agent.

Responsibility: Formulates executive communications, company-wide memos,
and internal event notices.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class InternalAnnouncementAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "InternalAnnouncementAgent"

    @property
    def intent(self) -> str:
        return Intent.ANNOUNCEMENT

    @property
    def prompt_filename(self) -> str:
        return "announcement.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["general_docs", "hr_policies"]
