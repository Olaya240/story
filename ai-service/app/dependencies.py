"""
dependencies.py — Dependency Injection container for Story Connect AI Multi-Agent system.

Provides singletons for:
  - Infrastructure (OllamaService, IntentClassifier)
  - Repositories (8x)
  - RAG Components (EmbeddingService, VectorStore, Retriever, KnowledgeService)
  - PromptLoader
  - Specialized AI Agents (8x)
  - AgentRegistry
  - ChatService
"""

from functools import lru_cache
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.agent_registry import AgentRegistry
from app.agents.announcement_agent import InternalAnnouncementAgent
from app.agents.base_agent import BaseAgent
from app.agents.career_agent import CareerAdvisorAgent
from app.agents.document_agent import DocumentAssistantAgent
from app.agents.general_agent import GeneralAgent
from app.agents.hr_policy_agent import HRPolicyAgent
from app.agents.recognition_agent import RecognitionGeneratorAgent
from app.agents.survey_agent import SurveyAnalyticsAgent
from app.agents.training_agent import TrainingRecommendationAgent
from app.db.database import get_db  # noqa: F401
from app.models.chat_models import Intent
from app.repositories.career_path_repository import CareerPathRepository
from app.repositories.certificate_repository import CertificateRepository
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.hr_policy_repository import HRPolicyRepository
from app.repositories.survey_repository import SurveyRepository
from app.repositories.training_repository import TrainingRepository
from app.services.chat_service import ChatService
from app.services.context_service import ContextService
from app.services.intent_classifier import IntentClassifier
from app.services.ollama_service import OllamaService
from app.services.prompt_loader import PromptLoader
from app.services.rag.embedding_service import EmbeddingService
from app.services.rag.knowledge_service import KnowledgeService
from app.services.rag.retriever import Retriever
from app.services.rag.vector_store import VectorStore
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


# ── Infrastructure ────────────────────────────────────────────────────────────

@lru_cache()
def get_ollama_service() -> OllamaService:
    return OllamaService()

@lru_cache()
def get_intent_classifier() -> IntentClassifier:
    return IntentClassifier()

@lru_cache()
def get_prompt_loader() -> PromptLoader:
    return PromptLoader()


# ── Repositories ──────────────────────────────────────────────────────────────

@lru_cache()
def get_training_repo() -> TrainingRepository:
    return TrainingRepository()

@lru_cache()
def get_policy_repo() -> HRPolicyRepository:
    return HRPolicyRepository()

@lru_cache()
def get_career_repo() -> CareerPathRepository:
    return CareerPathRepository()

@lru_cache()
def get_survey_repo() -> SurveyRepository:
    return SurveyRepository()

@lru_cache()
def get_employee_repo() -> EmployeeRepository:
    return EmployeeRepository()

@lru_cache()
def get_department_repo() -> DepartmentRepository:
    return DepartmentRepository()

@lru_cache()
def get_certificate_repo() -> CertificateRepository:
    return CertificateRepository()


# ── RAG Services ──────────────────────────────────────────────────────────────

@lru_cache()
def get_embedding_service() -> EmbeddingService:
    return EmbeddingService()

@lru_cache()
def get_vector_store() -> VectorStore:
    return VectorStore(embedding_service=get_embedding_service())

@lru_cache()
def get_retriever() -> Retriever:
    return Retriever(vector_store=get_vector_store())

@lru_cache()
def get_knowledge_service() -> KnowledgeService:
    return KnowledgeService(
        vector_store=get_vector_store(),
        retriever=get_retriever(),
        policy_repo=get_policy_repo(),
        training_repo=get_training_repo(),
        career_repo=get_career_repo(),
    )


# ── Context Service (PostgreSQL Bridge) ───────────────────────────────────────

@lru_cache()
def get_context_service() -> ContextService:
    return ContextService(
        training_repo=get_training_repo(),
        policy_repo=get_policy_repo(),
        career_repo=get_career_repo(),
        survey_repo=get_survey_repo(),
        employee_repo=get_employee_repo(),
        department_repo=get_department_repo(),
        certificate_repo=get_certificate_repo(),
    )


# ── Multi-Agent Registration ──────────────────────────────────────────────────

@lru_cache()
def get_agent_registry() -> AgentRegistry:
    """
    Build and inject all 8 specialized agents into AgentRegistry.
    """
    ollama = get_ollama_service()
    retriever = get_retriever()
    context = get_context_service()
    loader = get_prompt_loader()

    agent_map: dict[str, BaseAgent] = {
        Intent.HR_POLICY:               HRPolicyAgent(ollama, retriever, context, loader),
        Intent.TRAINING_RECOMMENDATION: TrainingRecommendationAgent(ollama, retriever, context, loader),
        Intent.CAREER_ADVICE:           CareerAdvisorAgent(ollama, retriever, context, loader),
        Intent.SURVEY_ANALYSIS:         SurveyAnalyticsAgent(ollama, retriever, context, loader),
        Intent.RECOGNITION:             RecognitionGeneratorAgent(ollama, retriever, context, loader),
        Intent.ANNOUNCEMENT:            InternalAnnouncementAgent(ollama, retriever, context, loader),
        Intent.PDF_SUMMARY:             DocumentAssistantAgent(ollama, retriever, context, loader),
        Intent.GENERAL_CHAT:            GeneralAgent(ollama, retriever, context, loader),
    }

    logger.info(f"Initialized Multi-Agent Registry with {len(agent_map)} agents.")
    return AgentRegistry(agent_map)


# ── Application Orchestrator ─────────────────────────────────────────────────

@lru_cache()
def get_chat_service() -> ChatService:
    """
    Singleton ChatService — orchestrates Intent Detection -> Agent Selector -> Execution.
    """
    return ChatService(
        classifier=get_intent_classifier(),
        agent_registry=get_agent_registry(),
    )
