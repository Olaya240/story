"""
services/handlers/general_handler.py — General Chat fallback handler.

Handles intent: GENERAL_CHAT

This is the catch-all handler for messages that don't match any specific
domain intent. It provides friendly, helpful general assistance within the
Story Connect context.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class GeneralHandler(BaseHandler):
    """
    Handles GENERAL_CHAT intent (fallback).

    Acts as the default handler when no specific domain intent is detected.
    Provides helpful, professional general assistance related to Story Connect.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a helpful and friendly AI assistant for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You assist staff, managers, and workers with a wide range of topics: "
            "workplace questions, platform navigation, general hospitality knowledge, "
            "and any other workplace-related queries. "
            "Be concise, professional, warm, and helpful. "
            "If a question is clearly outside your expertise, acknowledge it honestly "
            "and suggest where the user can find the right help."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a general inquiry. "
            "Provide a helpful, clear, and professional response. "
            "Stay within the context of Story Connect and the hospitality industry."
        )
