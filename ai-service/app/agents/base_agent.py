"""
agents/base_agent.py — Abstract Base Class for Specialized AI Agents.

Implements the Template Method design pattern for multi-agent execution:
  1. Input Validation (`validate_input`)
  2. Custom Knowledge Retrieval Strategy (`retrieve_knowledge`)
  3. Prompt Template Rendering (`render_prompt`)
  4. Ollama Generation Call (`call_model`)
  5. Structured Output Formatting (`format_response` -> AgentResponse)

Every specialized agent inherits from BaseAgent and defines its specific behavior.
"""

from abc import ABC, abstractmethod
import asyncio
from typing import Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.agent_models import AgentResponse, SourceCitation
from app.services.context_service import ContextService
from app.services.ollama_service import OllamaService
from app.services.prompt_loader import PromptLoader
from app.services.rag.grounding import build_context_and_citations, evaluate_grounding
from app.services.rag.retriever import Retriever, RetrievedChunk
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class BaseAgent(ABC):
    """
    Abstract Base Agent enforcing single responsibility, custom retrieval, and structured JSON output.
    """

    def __init__(
        self,
        ollama_service: OllamaService,
        retriever: Retriever,
        context_service: ContextService,
        prompt_loader: PromptLoader,
    ) -> None:
        self.ollama = ollama_service
        self.retriever = retriever
        self.context_service = context_service
        self.prompt_loader = prompt_loader

    # ── Agent Metadata (Abstract Properties) ──────────────────────────────────

    @property
    @abstractmethod
    def name(self) -> str:
        """Agent class identifier (e.g. 'HRPolicyAgent')."""
        ...

    @property
    @abstractmethod
    def intent(self) -> str:
        """Target intent code handled by this agent (e.g. 'HR_POLICY')."""
        ...

    @property
    @abstractmethod
    def prompt_filename(self) -> str:
        """External prompt template filename (e.g. 'hr_policy.txt')."""
        ...

    @property
    def target_collections(self) -> list[str]:
        """Default vector collections searched by this agent."""
        return ["hr_policies", "training_docs", "general_docs"]

    @property
    def requires_grounding(self) -> bool:
        """
        When True, if no relevant knowledge chunks and no DB context are retrieved,
        the agent returns a controlled missing-info refusal without invoking LLM generation.
        Prevents hallucinated facts and policies.
        """
        return False

    # ── Agent Specific Overrides ──────────────────────────────────────────────

    def validate_input(self, message: str) -> bool:
        """
        Validate incoming message for agent compatibility. Override for custom validation.
        """
        return bool(message and message.strip())

    async def retrieve_knowledge(
        self,
        message: str,
        db: Optional[AsyncSession],
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> tuple[list[RetrievedChunk], str]:
        """
        Agent-specific Knowledge Retrieval Strategy.
        Combines Vector RAG chunks + PostgreSQL structured context.
        """
        # 1. RAG Vector Store search across agent's target collections
        chunks: list[RetrievedChunk] = []
        for coll in self.target_collections:
            r = self.retriever.retrieve(
                query=message,
                intent=self.intent,
                collection=coll,
                top_k=4,
                tenant_id=tenant_id,
                tenant_ids=tenant_ids,
            )
            chunks.extend(r)

        # Deduplicate chunks
        seen = set()
        dedup_chunks = []
        for c in chunks:
            if c.text not in seen:
                seen.add(c.text)
                dedup_chunks.append(c)

        # 2. PostgreSQL Context
        db_context = await self.context_service.get_context(
            intent=self.intent, db=db, message=message
        )

        return dedup_chunks, db_context

    async def prepare_execution(
        self,
        message: str,
        db: Optional[AsyncSession] = None,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> tuple[Optional[str], str, list[SourceCitation]]:
        """
        Shared retrieval, evidence validation, citation filtering, and prompt rendering
        used by both non-streaming (`process`) and streaming (`/chat/stream`) paths.

        Returns:
            (refusal_message, rendered_prompt, supporting_citations)
        """
        retrieved_chunks, db_context = await self.retrieve_knowledge(
            message=message, db=db, tenant_id=tenant_id, tenant_ids=tenant_ids
        )

        evaluation = await asyncio.to_thread(
            evaluate_grounding,
            question=message,
            chunks=retrieved_chunks,
            db_context=db_context,
            requires_grounding=self.requires_grounding,
            ollama=self.ollama if self.requires_grounding else None,
        )

        if evaluation.status == "UNSUPPORTED":
            logger.info(
                f"[{self.name}] Grounding check refused unsupported query "
                f"(retrieved={len(retrieved_chunks)})."
            )
            return (
                evaluation.refusal_message
                or "I couldn't find this information in the available company documents.",
                "",
                [],
            )

        full_context, citations = build_context_and_citations(
            evaluation=evaluation,
            intent=self.intent,
            db_context=db_context,
        )

        prompt = self.prompt_loader.render(
            filename=self.prompt_filename,
            context=full_context,
            question=message,
        )
        return None, prompt, citations

    # ── Template Method Execution Pipeline ─────────────────────────────────────

    async def process(
        self,
        message: str,
        confidence: float = 1.0,
        db: Optional[AsyncSession] = None,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> AgentResponse:
        """
        Execute full specialized agent pipeline and return structured AgentResponse.
        """
        logger.info(f"[{self.name}] Executing agent pipeline for message len={len(message)}")

        # 1. Validation
        if not self.validate_input(message):
            return AgentResponse(
                agent=self.name,
                intent=self.intent,
                confidence=confidence,
                sources=[],
                answer="Invalid request: message cannot be empty.",
            )

        # 2-4. Retrieval, Evidence Validation, Citation Filtering & Prompt Rendering
        refusal, prompt, citations = await self.prepare_execution(
            message=message, db=db, tenant_id=tenant_id, tenant_ids=tenant_ids
        )
        if refusal is not None:
            return AgentResponse(
                agent=self.name,
                intent=self.intent,
                confidence=confidence,
                sources=[],
                answer=refusal,
            )

        # 5. Call Ollama Model in thread pool (non-blocking async)
        answer = await asyncio.to_thread(
            self.ollama.generate, prompt=prompt, system_prompt=""
        )

        logger.info(f"[{self.name}] Completed execution ({len(answer)} chars)")

        # 6. Structured Output
        return AgentResponse(
            agent=self.name,
            intent=self.intent,
            confidence=confidence,
            sources=citations,
            answer=answer,
        )
