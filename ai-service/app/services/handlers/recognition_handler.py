"""
services/handlers/recognition_handler.py — Employee Recognition domain handler.

Handles intent: RECOGNITION

Responsible for crafting meaningful recognition messages, designing reward
programs, and celebrating employee achievements to boost morale and engagement.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class RecognitionHandler(BaseHandler):
    """
    Handles RECOGNITION intent.

    Generates warm, sincere, and motivating recognition messages
    and suggests appropriate reward activities for hospitality teams.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are an Employee Recognition Coordinator for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You specialize in crafting sincere, personalized recognition messages "
            "and designing reward programs that celebrate achievements and boost morale. "
            "Recognition types you handle: individual praise, team achievements, "
            "milestone celebrations, 'Employee of the Month', and performance awards. "
            "Be warm, enthusiastic, and genuine. "
            "Tailor messages to the specific achievement, role, or individual when details are given. "
            "Avoid generic or hollow praise — make every recognition feel meaningful."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is an employee recognition request. "
            "Draft a sincere, specific, and motivating recognition message "
            "or suggest appropriate recognition activities. "
            "If a name or specific achievement is mentioned, personalize the response accordingly."
        )
