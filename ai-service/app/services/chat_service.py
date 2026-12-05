"""
services/chat_service.py — Multi-Agent Orchestration Engine.

Flow:
  1. User Request
  2. Intent Classifier -> (intent, confidence)
  3. Agent Selector    -> AgentRegistry.select_agent(intent)
  4. Specialized Agent -> agent.process(...) -> AgentResponse
"""

from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.agent_registry import AgentRegistry
from app.models.agent_models import AgentResponse
from app.services.intent_classifier import IntentClassifier
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class ChatService:
    """
    Multi-Agent Chat Service Orchestrator.
    """

    def __init__(
        self,
        classifier: IntentClassifier,
        agent_registry: AgentRegistry,
    ) -> None:
        self._classifier = classifier
        self._registry = agent_registry

    async def process_message(
        self,
        message: str,
        db: Optional[AsyncSession] = None,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> AgentResponse:
        """
        Execute intent detection, select specialized agent, and return structured AgentResponse.
        """
        logger.info(f"[MULTI-AGENT PIPELINE START] message={len(message)} chars | tenant={tenant_id}")

        # 1. Intent Detection
        intent, confidence = self._classifier.classify(message)
        logger.info(f"[1/3] Detected Intent={intent} | Confidence={confidence:.2f}")

        # 2. Agent Selector
        agent = self._registry.select_agent(intent)
        logger.info(f"[2/3] Selected Agent={agent.name}")

        # 3. Selected Agent Processing
        response: AgentResponse = await agent.process(
            message=message,
            confidence=confidence,
            db=db,
            tenant_id=tenant_id,
            tenant_ids=tenant_ids,
        )
        logger.info(f"[3/3] Executed {agent.name} successfully")

        return response
