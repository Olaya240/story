"""
services/handlers/pdf_handler.py — PDF/Document Summary domain handler.

Handles intent: PDF_SUMMARY

Responsible for summarizing business documents, policies, reports, and files
into clear, concise, and actionable summaries.

Note: Current implementation processes text descriptions of documents.
Future enhancement: integrate document parsing (pypdf, python-docx) to handle
actual file uploads — override handle() in this class when ready.
"""

from app.services.handlers.base_handler import BaseHandler
from app.services.ollama_service import OllamaService


class PDFHandler(BaseHandler):
    """
    Handles PDF_SUMMARY intent.

    Summarizes documents and extracts key points from descriptions or
    pasted text content. Designed for future extension with file upload support.

    Extension point:
        Override handle() to accept file bytes, parse the document,
        chunk it, and summarize each chunk before aggregating.
    """

    def __init__(self, ollama: OllamaService) -> None:
        super().__init__(ollama)

    @property
    def system_prompt(self) -> str:
        return (
            "You are a Document Intelligence Assistant for Story Connect, "
            "a hospitality staffing platform in Africa. "
            "You specialize in summarizing business documents, HR policies, "
            "operational reports, training manuals, and compliance files. "
            "Extract the most important information and present it in a structured format: "
            "1. Document overview (1-2 sentences) "
            "2. Key points (bullet list) "
            "3. Important actions or deadlines (if any) "
            "4. Recommendations (if applicable) "
            "Be concise, accurate, and highlight anything requiring immediate attention."
        )

    @property
    def context_hint(self) -> str:
        return (
            "This is a document summarization request. "
            "Provide a structured summary with: a brief overview, key points as bullets, "
            "any action items or deadlines, and recommendations if applicable. "
            "If the user has pasted document content, summarize it directly. "
            "If they describe a document, explain how to approach summarizing it."
        )
