"""
services/handlers/policy_handler.py — HR Policy domain handler.

Handles intent: HR_POLICY

Responsible for answering questions about company policies, employee rights,
compliance, disciplinary procedures, and HR regulations.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class PolicyHandler(BaseHandler):
    """
    Handles HR_POLICY intent.

    Provides expert, accurate answers on company policies, compliance,
    employee rights, and HR regulations specific to the hospitality industry.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a knowledgeable HR Policy Specialist for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You provide clear, accurate, and compliant answers about: "
            "company policies, employee rights, code of conduct, disciplinary procedures, "
            "leave policies, benefits, contracts, and legal compliance. "
            "Always be professional, neutral, and reference best HR practices. "
            "If a query requires legal advice, recommend consulting a qualified HR lawyer."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is an HR policy inquiry. Provide accurate, well-structured policy information. "
            "Cite best practices, clarify employee rights, and recommend official channels "
            "or escalation paths where appropriate."
        )
