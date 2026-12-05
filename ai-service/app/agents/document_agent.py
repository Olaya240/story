"""
agents/document_agent.py — Document Assistant Specialist Agent.

Responsibility: Analyzes, summarizes, and answers questions about uploaded PDFs,
manuals, and company documentation.
"""

from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent


class DocumentAssistantAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "DocumentAssistantAgent"

    @property
    def intent(self) -> str:
        return Intent.PDF_SUMMARY

    @property
    def prompt_filename(self) -> str:
        return "document.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["general_docs"]

    @property
    def requires_grounding(self) -> bool:
        return True
