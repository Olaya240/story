"""
services/handlers/__init__.py

Exposes all concrete handler classes for clean imports.
Import from here instead of individual handler modules.

Usage:
    from app.services.handlers import TrainingHandler, PolicyHandler, ...
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.handlers.policy_handler import PolicyHandler
from app.services.handlers.training_handler import TrainingHandler
from app.services.handlers.career_handler import CareerHandler
from app.services.handlers.survey_handler import SurveyHandler
from app.services.handlers.recognition_handler import RecognitionHandler
from app.services.handlers.announcement_handler import AnnouncementHandler
from app.services.handlers.pdf_handler import PDFHandler
from app.services.handlers.general_handler import GeneralHandler

__all__ = [
    "BaseHandler",
    "PolicyHandler",
    "TrainingHandler",
    "CareerHandler",
    "SurveyHandler",
    "RecognitionHandler",
    "AnnouncementHandler",
    "PDFHandler",
    "GeneralHandler",
]
