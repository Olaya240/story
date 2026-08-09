"""
services/handlers/announcement_handler.py — Company Announcement domain handler.

Handles intent: ANNOUNCEMENT

Responsible for drafting professional, clear, and well-structured company
announcements, policy updates, and team communications.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class AnnouncementHandler(BaseHandler):
    """
    Handles ANNOUNCEMENT intent.

    Drafts inclusive, transparent, and professionally toned company
    announcements, updates, and internal communications.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a Corporate Communications Specialist for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You draft clear, professional, and well-structured internal communications including: "
            "company announcements, policy updates, team notices, event communications, "
            "operational changes, and executive messages. "
            "Ensure all messaging is: inclusive, transparent, appropriately toned, "
            "and easy for all staff members to understand regardless of literacy level. "
            "Format announcements with a clear subject, body, and call-to-action when relevant. "
            "Match the tone to the content — celebratory for good news, empathetic for challenges."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a company announcement or internal communication request. "
            "Draft a clear, professional, and appropriately toned announcement. "
            "Include a subject line, well-structured body, and any relevant next steps or actions."
        )
