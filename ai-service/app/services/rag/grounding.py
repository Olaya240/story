"""
services/rag/grounding.py — Evidence Validation & Grounding Safeguards for RAG.

Prevents grounded agents (e.g. HRPolicyAgent, DocumentAssistantAgent) from
hallucinating procedures, contacts, rules, or facts when retrieved ChromaDB
chunks are irrelevant or only partially answer the user's question.
"""

from dataclasses import dataclass, field
import json
import re
from typing import Literal, Optional

from app.models.agent_models import SourceCitation
from app.services.ollama_service import OllamaService
from app.services.rag.retriever import RetrievedChunk
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

EMPTY_KB_REFUSAL = "I couldn't find this information in the company knowledge base."
UNSUPPORTED_DOCS_REFUSAL = "I couldn't find this information in the available company documents."

# Generic/meta words that do not carry topic-specific evidence requirements.
_STOPWORDS = frozenset({
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "could", "did", "do",
    "does", "for", "from", "had", "has", "have", "how", "i", "if", "in", "into",
    "is", "it", "its", "may", "me", "my", "no", "not", "of", "on", "or", "our",
    "should", "so", "that", "the", "their", "them", "there", "these", "they",
    "this", "to", "us", "was", "we", "were", "what", "when", "where", "which",
    "who", "why", "will", "with", "would", "you", "your",
    # Meta / framing words common in policy questions
    "according", "about", "answer", "company", "connect", "detail", "details",
    "document", "documents", "employee", "employees", "exact", "explain",
    "give", "help", "include", "information", "list", "main", "mention",
    "policy", "policies", "provide", "question", "source", "sources", "state",
    "stated", "story", "tell", "under", "code", "conduct",
})


@dataclass
class GroundingEvaluation:
    status: Literal["SUPPORTED", "PARTIAL", "UNSUPPORTED"]
    supporting_chunks: list[RetrievedChunk] = field(default_factory=list)
    use_db_context: bool = False
    missing_terms: list[str] = field(default_factory=list)
    refusal_message: Optional[str] = None


def _extract_substantive_terms(question: str) -> list[str]:
    """Extract lowercase content terms (>= 3 chars) excluding stopwords and framing words."""
    tokens = re.findall(r"[a-zA-Z0-9]+", question.lower())
    seen: set[str] = set()
    terms: list[str] = []
    for tok in tokens:
        if len(tok) < 3 or tok in _STOPWORDS:
            continue
        if tok not in seen:
            seen.add(tok)
            terms.append(tok)
    return terms


def _term_matches_text(term: str, text_lower: str) -> bool:
    """Match exact word or shared 5-char stem (e.g. report/reporting, confident/confidentiality)."""
    if re.search(rf"\b{re.escape(term)}\b", text_lower):
        return True
    if len(term) >= 5:
        stem = term[:5]
        if re.search(rf"\b{re.escape(stem)}[a-z0-9]*\b", text_lower):
            return True
    return False


def _matched_terms(terms: list[str], text: str) -> set[str]:
    text_lower = text.lower()
    return {t for t in terms if _term_matches_text(t, text_lower)}


def _llm_verify_evidence(
    question: str,
    chunks: list[RetrievedChunk],
    db_context: str,
    ollama: OllamaService,
) -> Optional[dict]:
    """
    Lightweight local-Mistral evidence check.
    Returns parsed JSON dict or None if Ollama is mocked/unavailable/unparseable.
    """
    passages = [f"[CHUNK {i}] ({c.title}): {c.text.strip()}" for i, c in enumerate(chunks)]
    if db_context and db_context.strip():
        passages.append(f"[DB]: {db_context.strip()[:600]}")

    prompt = (
        "You are an evidence auditor. Determine whether the passages below EXPLICITLY "
        "contain facts answering the question.\n"
        "Respond ONLY with valid JSON: "
        '{"status":"SUPPORTED|PARTIAL|UNSUPPORTED","supporting_indices":[0]}\n'
        "Use UNSUPPORTED if the passages do not answer the question.\n"
        "Use PARTIAL if they answer only part of the question.\n\n"
        f"PASSAGES:\n{chr(10).join(passages)}\n\n"
        f"QUESTION: {question}\nJSON:"
    )
    try:
        raw = ollama.generate(prompt=prompt, system_prompt="", temperature=0.0, max_tokens=100)
    except Exception:
        return None

    if not isinstance(raw, str) or not raw.strip():
        return None

    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        return None
    try:
        parsed = json.loads(match.group(0))
        if isinstance(parsed, dict) and parsed.get("status") in {"SUPPORTED", "PARTIAL", "UNSUPPORTED"}:
            return parsed
    except Exception:
        return None
    return None


def evaluate_grounding(
    question: str,
    chunks: list[RetrievedChunk],
    db_context: str,
    requires_grounding: bool,
    ollama: Optional[OllamaService] = None,
) -> GroundingEvaluation:
    """
    Validate that retrieved chunks / DB context actually support the question.
    Filters out irrelevant chunks so citations reflect only supporting sources.
    """
    has_db = bool(db_context and db_context.strip())

    if not requires_grounding:
        return GroundingEvaluation(
            status="SUPPORTED",
            supporting_chunks=list(chunks),
            use_db_context=has_db,
        )

    if not chunks and not has_db:
        return GroundingEvaluation(
            status="UNSUPPORTED",
            refusal_message=EMPTY_KB_REFUSAL,
        )

    terms = _extract_substantive_terms(question)
    chunk_matches: list[tuple[RetrievedChunk, set[str]]] = [
        (c, _matched_terms(terms, c.text)) for c in chunks
    ]
    db_matches = _matched_terms(terms, db_context) if has_db else set()

    supporting_chunks = [c for c, matched in chunk_matches if matched]
    all_matched: set[str] = set(db_matches)
    for _, matched in chunk_matches:
        all_matched.update(matched)

    # If no substantive terms matched anywhere, check if high-similarity paraphrase exists via LLM.
    if terms and not supporting_chunks and not db_matches:
        max_score = max((c.score for c in chunks), default=0.0)
        if max_score >= 0.55 and ollama is not None:
            verdict = _llm_verify_evidence(question, chunks, db_context, ollama)
            if verdict and verdict.get("status") in {"SUPPORTED", "PARTIAL"}:
                indices = [
                    i for i in verdict.get("supporting_indices", [])
                    if isinstance(i, int) and 0 <= i < len(chunks)
                ]
                if indices or has_db:
                    return GroundingEvaluation(
                        status=verdict["status"],
                        supporting_chunks=[chunks[i] for i in indices],
                        use_db_context=has_db,
                    )
        return GroundingEvaluation(
            status="UNSUPPORTED",
            refusal_message=UNSUPPORTED_DOCS_REFUSAL,
        )

    # Optional LLM check to catch cases where keyword overlap exists but answer is still missing.
    if ollama is not None and (supporting_chunks or has_db):
        verdict = _llm_verify_evidence(
            question, supporting_chunks or chunks, db_context if db_matches else "", ollama
        )
        if verdict is not None:
            if verdict.get("status") == "UNSUPPORTED":
                return GroundingEvaluation(
                    status="UNSUPPORTED",
                    refusal_message=UNSUPPORTED_DOCS_REFUSAL,
                )
            indices = [
                i for i in verdict.get("supporting_indices", [])
                if isinstance(i, int) and 0 <= i < len(supporting_chunks)
            ]
            if indices:
                supporting_chunks = [supporting_chunks[i] for i in indices]

    missing_terms = [t for t in terms if t not in all_matched]
    status: Literal["SUPPORTED", "PARTIAL"] = "PARTIAL" if missing_terms else "SUPPORTED"

    return GroundingEvaluation(
        status=status,
        supporting_chunks=supporting_chunks,
        use_db_context=bool(db_matches),
        missing_terms=missing_terms,
    )


def build_context_and_citations(
    evaluation: GroundingEvaluation,
    intent: str,
    db_context: str = "",
) -> tuple[str, list[SourceCitation]]:
    """Assemble prompt context and SourceCitation list strictly from supporting evidence."""
    context_parts: list[str] = []
    citations: list[SourceCitation] = []

    if evaluation.supporting_chunks:
        context_parts.append("=== KNOWLEDGE CHUNKS ===")
        for chunk in evaluation.supporting_chunks:
            context_parts.append(f"[{chunk.title}]\n{chunk.text.strip()}")
            citations.append(
                SourceCitation(
                    title=chunk.title,
                    source_type=chunk.source_type,
                    score=chunk.score,
                    collection=chunk.collection,
                    metadata=chunk.metadata,
                )
            )

    if evaluation.use_db_context and db_context and db_context.strip():
        context_parts.append("\n=== DATABASE RECORDS ===")
        context_parts.append(db_context.strip())
        citations.append(
            SourceCitation(
                title="Story Connect PostgreSQL DB",
                source_type="database",
                score=1.0,
                metadata={"entity": intent},
            )
        )

    if evaluation.status == "PARTIAL" and evaluation.missing_terms:
        missing_str = ", ".join(evaluation.missing_terms)
        context_parts.append(
            "\n=== GROUNDING CONSTRAINT ===\n"
            f"The retrieved documents do NOT contain information about: {missing_str}. "
            "Answer ONLY the part(s) explicitly stated in the passages above, cite the "
            "supporting document title, and clearly state that the remaining part(s) were "
            "not found in the available company documents. Do NOT invent missing details."
        )

    full_context = "\n\n".join(context_parts) if context_parts else "No relevant context found."
    return full_context, citations
