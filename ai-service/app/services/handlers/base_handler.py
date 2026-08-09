"""
services/handlers/base_handler.py — Abstract base for all domain handlers.

Uses the Template Method pattern:
  - BaseHandler.handle() runs the full flow (prompt build + Ollama call)
  - Subclasses define system_prompt and context_hint only
  - No subclass needs to know about Ollama or prompt structure

DB Context Integration:
  handle() now accepts db_context: str — real data fetched from PostgreSQL
  by ContextService before the handler is called. When populated, this
  grounds the AI response in actual company records rather than generated data.

Async Strategy:
  handle() itself is sync (pure prompt building + Ollama HTTP call).
  The AIRouter wraps it in asyncio.to_thread() so the event loop is never
  blocked by the synchronous requests.Session call to Ollama.
"""

from abc import ABC, abstractmethod

from app.services.ollama_service import OllamaService
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class BaseHandler(ABC):
    """
    Abstract base class for all domain-specific AI handlers.

    Concrete implementations must define:
      - system_prompt (str): Sets the AI persona and constraints.
      - context_hint  (str): Short description of the handler's domain.

    Optionally override:
      - _build_prompt() for custom prompt structure.

    Constructor Args:
        ollama: Shared OllamaService instance (injected by DI container).
    """

    def __init__(self, ollama: OllamaService) -> None:
        self._ollama = ollama

    # ── Abstract Properties ───────────────────────────────────────────────────

    @property
    @abstractmethod
    def system_prompt(self) -> str:
        """
        The system instruction sent to Mistral before the user message.
        Defines the AI's persona, constraints, and response style for this domain.
        """
        ...

    @property
    @abstractmethod
    def context_hint(self) -> str:
        """
        Short description of this handler's domain (used in prompt assembly).
        Example: "HR policy advisor for hospitality companies"
        """
        ...

    # ── Template Method ───────────────────────────────────────────────────────

    def handle(self, message: str, db_context: str = "") -> str:
        """
        Build the prompt and call Mistral via OllamaService.

        This is the Template Method — it never needs to be overridden.
        Subclasses customize behavior through system_prompt and context_hint.

        Args:
            message:    The raw user message from the API request.
            db_context: Real data from PostgreSQL (formatted by ContextService).
                        Empty string means AI uses general knowledge.

        Returns:
            The AI-generated response string.

        Raises:
            ConnectionError: Ollama is unreachable.
            TimeoutError:    Ollama response timed out.
            RuntimeError:    Unexpected generation error.
        """
        prompt = self._build_prompt(message, db_context)
        logger.debug(
            f"[{self.__class__.__name__}] Calling Ollama "
            f"| msg={len(message)} chars "
            f"| db_context={'yes' if db_context else 'none'}"
        )
        return self._ollama.generate(prompt, system_prompt=self.system_prompt)

    def _build_prompt(self, message: str, db_context: str) -> str:
        """
        Assemble the final user prompt sent to Mistral.

        Structure:
          1. Domain context hint (always present)
          2. Database context block (only if DB data was fetched)
          3. User message
          4. Response instruction

        The DB context section is injected between the domain hint and the
        user message so the AI reads real data BEFORE seeing the question.
        """
        parts = [f"Domain context: {self.context_hint}"]

        if db_context:
            parts.append(
                "\n--- Real Company Data from Story Connect Database ---\n"
                + db_context
                + "\n--- End of Database Context ---"
            )

        parts.append(f"\nUser message: {message}")
        parts.append(
            "\nBased on the above context and data, provide a clear, "
            "practical, and professional response. "
            "Reference specific items from the database context when available."
        )

        return "\n".join(parts)
