"""
services/rag/prompt_builder.py — RAG Prompt Builder.

Constructs strict, anti-hallucination prompts for local Mistral model.
Combines Vector Retrieval Chunks + PostgreSQL Structured Context + User Question.
Enforces the mandatory missing-info fallback directive.
"""

from typing import Optional
from app.services.rag.retriever import RetrievedChunk
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

MISSING_INFO_MESSAGE = "I couldn't find this information in the company knowledge base."


class PromptBuilder:
    """
    Assembles system and user prompts for Mistral with strict grounding rules.
    """

    SYSTEM_INSTRUCTIONS = (
        "You are the official Story Connect AI assistant. "
        "Your task is to answer user requests strictly using the provided Company Knowledge Base and Database records.\n"
        "RULES:\n"
        "1. Never invent or hallucinate company policies, rules, or data.\n"
        "2. Base your answer strictly on the provided context.\n"
        "3. If the provided context does NOT contain sufficient information to answer the question, "
        f"you MUST state exactly: \"{MISSING_INFO_MESSAGE}\"\n"
        "4. Be professional, clear, and direct."
    )

    def build(
        self,
        user_message: str,
        retrieved_chunks: list[RetrievedChunk],
        db_context: str = "",
        domain_hint: str = "",
    ) -> tuple[str, str]:
        """
        Build (system_prompt, user_prompt) tuple for Ollama generation.
        """
        prompt_parts = []

        if domain_hint:
            prompt_parts.append(f"Domain Focus: {domain_hint}")

        # 1. Vector Store Retrieved Knowledge
        if retrieved_chunks:
            prompt_parts.append("\n=== KNOWLEDGE BASE CONTEXT (Vector Search) ===")
            for idx, chunk in enumerate(retrieved_chunks, start=1):
                prompt_parts.append(
                    f"[{idx}] Source: {chunk.title} ({chunk.source_type})\n{chunk.text.strip()}\n"
                )

        # 2. Database Structured Context
        if db_context:
            prompt_parts.append("\n=== DATABASE RECORDS (PostgreSQL Context) ===")
            prompt_parts.append(db_context.strip())

        # If absolutely no context retrieved from either Vector DB or PostgreSQL
        if not retrieved_chunks and not db_context:
            prompt_parts.append(
                "\n=== NO RELEVANT CONTEXT FOUND ==="
                "\nNo company knowledge or database records matched this request."
            )

        prompt_parts.append(f"\n=== USER QUESTION ===\n{user_message}")

        prompt_parts.append(
            "\nInstruction: Formulate your response using only the context provided above. "
            f"If the answer cannot be found in the context, output: \"{MISSING_INFO_MESSAGE}\""
        )

        user_prompt = "\n".join(prompt_parts)
        return self.SYSTEM_INSTRUCTIONS, user_prompt
