"""
agents/agent_registry.py — Central Agent Registry & Selector.

Maintains a registry of specialized AI Agents mapped by Intent code.
Automatically selects and dispatches requests to the appropriate agent.

Architecture:
  ChatService
      └── AgentRegistry.select_agent(intent)
              └── BaseAgent.process(message, confidence, db, tenant_id) -> AgentResponse
"""

from typing import Optional
from app.agents.base_agent import BaseAgent
from app.models.chat_models import Intent
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class AgentRegistry:
    """
    Central Multi-Agent Selector and Registry.
    """

    def __init__(self, agent_map: dict[str, BaseAgent]) -> None:
        if not agent_map:
            raise ValueError("AgentRegistry: agent_map must not be empty.")
        self._registry = agent_map
        logger.info(
            f"AgentRegistry initialized with {len(self._registry)} agent(s): "
            f"[{', '.join(a.name for a in self._registry.values())}]"
        )

    def select_agent(self, intent: str) -> BaseAgent:
        """
        Select the specialized AI agent matching the detected intent.
        Falls back to GeneralAgent if intent is unregistered.
        """
        agent = self._registry.get(intent)
        if agent is None:
            logger.warning(
                f"No agent registered for intent '{intent}'. "
                f"Falling back to GeneralAgent."
            )
            agent = self._registry.get(Intent.GENERAL_CHAT)

        if agent is None:
            raise RuntimeError("AgentRegistry: GeneralAgent fallback is missing.")

        logger.info(f"Agent Selector matched intent [{intent}] -> {agent.name}")
        return agent

    def list_agents(self) -> list[str]:
        """Return names of all registered agents."""
        return [agent.name for agent in self._registry.values()]
