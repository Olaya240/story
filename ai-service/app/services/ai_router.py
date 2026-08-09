"""
services/ai_router.py — Central AI Router (async dispatch).

Dispatches classified intents to their registered domain handlers.
Now async: wraps sync handler.handle() calls in asyncio.to_thread()
so the blocking Ollama HTTP call never freezes the FastAPI event loop.

Receives db_context (real DB data from ContextService) and passes it
to the resolved handler, enabling DB-grounded AI responses.
"""

import asyncio

from app.models.chat_models import Intent
from app.services.handlers.base_handler import BaseHandler
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class AIRouter:
    """
    Dispatches classified intents to their corresponding domain handler.

    Constructor Args:
        handler_registry (dict[str, BaseHandler]):
            Mapping of Intent values → concrete handler instances.
            Built and injected by the DI container (dependencies.py).
    """

    def __init__(self, handler_registry: dict[str, BaseHandler]) -> None:
        if not handler_registry:
            raise ValueError("AIRouter: handler_registry must not be empty.")
        self._registry = handler_registry
        logger.info(
            f"AIRouter initialized with {len(self._registry)} handler(s): "
            f"[{', '.join(self._registry.keys())}]"
        )

    # ── Public Interface ──────────────────────────────────────────────────────

    async def dispatch(
        self, message: str, intent: str, db_context: str = ""
    ) -> str:
        """
        Async dispatch: resolves handler and runs it in a thread pool.

        The handler's .handle() is sync (calls requests.Session → Ollama).
        asyncio.to_thread() runs it on a thread pool executor so the
        FastAPI event loop is not blocked during the AI generation.

        Args:
            message:    Raw user message.
            intent:     Classified intent string.
            db_context: Pre-fetched DB data (formatted text from ContextService).

        Returns:
            AI-generated answer string from the resolved handler.
        """
        handler = self._registry.get(intent)

        if handler is None:
            logger.warning(
                f"No handler for intent '{intent}'. "
                f"Falling back to GENERAL_CHAT."
            )
            handler = self._registry.get(Intent.GENERAL_CHAT)

        if handler is None:
            raise RuntimeError(
                "AIRouter: GENERAL_CHAT fallback handler is not registered."
            )

        logger.info(
            f"Dispatching [{intent}] → {handler.__class__.__name__} "
            f"| db_context={'yes' if db_context else 'none'}"
        )

        # Run sync Ollama call in thread pool — never blocks event loop
        return await asyncio.to_thread(handler.handle, message, db_context)

    def registered_intents(self) -> list[str]:
        """Return sorted list of all registered intent keys."""
        return sorted(self._registry.keys())
