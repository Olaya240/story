"""
services/context_service.py — DB-to-AI Context Bridge (RAG Layer).

ContextService is the Retrieval-Augmented Generation (RAG) component.
It sits between the intent classifier and the AI handlers, fetching
real database records and formatting them as readable text context
that gets injected into Mistral's prompt.

Without ContextService:  AI generates fictional company data
With ContextService:     AI references REAL training programs, policies, etc.

Architecture:
    ChatService
        ├── IntentClassifier → (intent, confidence)
        ├── ContextService.get_context(intent, db) → "Real DB data as text"
        └── AIRouter.dispatch(message, intent, db_context) → answer

Design principles:
  - One method per intent (clear, testable, extensible)
  - Graceful degradation: returns "" on any DB error (AI still responds)
  - No AI calls — purely a DB → text formatter
  - Injected repositories (no hard-coded queries)
"""

from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.career_path import CareerPath
from app.db.models.hr_policy import HRPolicy
from app.db.models.survey import Survey
from app.db.models.training import Training
from app.db.models.certificate import Certificate
from app.models.chat_models import Intent
from app.repositories.career_path_repository import CareerPathRepository
from app.repositories.certificate_repository import CertificateRepository
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.hr_policy_repository import HRPolicyRepository
from app.repositories.survey_repository import SurveyRepository
from app.repositories.training_repository import TrainingRepository
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class ContextService:
    """
    Fetches and formats database records as plain-text context strings
    for injection into AI handler prompts.

    Constructor Args:
        training_repo:   TrainingRepository
        policy_repo:     HRPolicyRepository
        career_repo:     CareerPathRepository
        survey_repo:     SurveyRepository
        employee_repo:   EmployeeRepository
        department_repo: DepartmentRepository
        certificate_repo:CertificateRepository
    """

    def __init__(
        self,
        training_repo: TrainingRepository,
        policy_repo: HRPolicyRepository,
        career_repo: CareerPathRepository,
        survey_repo: SurveyRepository,
        employee_repo: EmployeeRepository,
        department_repo: DepartmentRepository,
        certificate_repo: CertificateRepository,
    ) -> None:
        self._training = training_repo
        self._policy = policy_repo
        self._career = career_repo
        self._survey = survey_repo
        self._employee = employee_repo
        self._department = department_repo
        self._certificate = certificate_repo

    # ── Public Interface ──────────────────────────────────────────────────────

    async def get_context(
        self, intent: str, db: Optional[AsyncSession], message: str = ""
    ) -> str:
        """
        Return a formatted text block of DB data relevant to the given intent.

        Args:
            intent:  The classified intent string (Intent enum value).
            db:      The async DB session (None if DB is not configured).
            message: The original user message — used for keyword extraction.

        Returns:
            A multi-line string of real DB data, or "" if DB is unavailable
            or the intent has no DB context to offer.
        """
        if db is None:
            logger.debug(f"No DB session — skipping context for intent={intent}")
            return ""

        try:
            if hasattr(db, "begin_nested"):
                async with db.begin_nested():
                    return await self._dispatch_intent(intent, db, message)
            return await self._dispatch_intent(intent, db, message)
        except Exception as exc:
            msg = str(exc)
            if "does not exist" in msg or "UndefinedTableError" in msg:
                logger.debug(f"ContextService skipped missing legacy table for intent={intent}")
            else:
                logger.error(
                    f"ContextService failed for intent={intent}: {exc}",
                    exc_info=True,
                )
            return ""  # Graceful degradation — AI responds without DB context

    async def _dispatch_intent(
        self, intent: str, db: AsyncSession, message: str
    ) -> str:
        match intent:
            case Intent.TRAINING_RECOMMENDATION:
                return await self._training_context(db, message)
            case Intent.HR_POLICY:
                return await self._policy_context(db, message)
            case Intent.CAREER_ADVICE:
                return await self._career_context(db, message)
            case Intent.SURVEY_ANALYSIS:
                return await self._survey_context(db)
            case Intent.RECOGNITION:
                return await self._recognition_context(db)
            case _:
                return ""

    # ── Intent-Specific Context Builders ─────────────────────────────────────

    async def _training_context(self, db: AsyncSession, message: str) -> str:
        """
        Fetch active training programs.
        If the message mentions a specific role, filter by it.
        Otherwise return all active trainings.
        """
        # Simple role extraction from message keywords
        role_keywords = [
            "receptionist", "waiter", "waitress", "chef", "cook",
            "manager", "supervisor", "barista", "bartender", "housekeeper",
            "security", "driver", "cleaner", "nurse", "engineer",
        ]
        detected_role = next(
            (kw for kw in role_keywords if kw in message.lower()), None
        )

        if detected_role:
            trainings = await self._training.get_by_role(db, detected_role)
            logger.info(f"Fetched {len(trainings)} trainings for role='{detected_role}'")
        else:
            trainings = await self._training.get_active(db, limit=15)
            logger.info(f"Fetched {len(trainings)} active trainings (no role filter)")

        return self._format_trainings(trainings)

    async def _policy_context(self, db: AsyncSession, message: str) -> str:
        """
        Fetch HR policies, filtering by category if detectable from message.
        """
        category_keywords = {
            "leave": ["leave", "vacation", "holiday", "absence", "sick", "annual"],
            "conduct": ["conduct", "behavior", "disciplin", "misconduct"],
            "benefits": ["benefit", "insurance", "allowance", "bonus", "salary"],
            "attendance": ["attendance", "punctual", "late", "tardiness", "clock"],
            "travel": ["travel", "business trip", "reimbursement", "expenses"],
            "safety": ["safety", "health", "accident", "hazard", "emergency"],
        }
        msg_lower = message.lower()
        detected_category = next(
            (
                cat
                for cat, kws in category_keywords.items()
                if any(kw in msg_lower for kw in kws)
            ),
            None,
        )

        if detected_category:
            policies = await self._policy.get_by_category(db, detected_category)
            logger.info(f"Fetched {len(policies)} policies for category='{detected_category}'")
        else:
            policies = await self._policy.get_active(db, limit=10)
            logger.info(f"Fetched {len(policies)} active policies (no category filter)")

        return self._format_policies(policies)

    async def _career_context(self, db: AsyncSession, message: str) -> str:
        """Fetch active career paths as context for career advice."""
        paths = await self._career.get_active(db, limit=10)
        logger.info(f"Fetched {len(paths)} career paths")
        return self._format_career_paths(paths)

    async def _survey_context(self, db: AsyncSession) -> str:
        """Fetch surveys with responses for analysis context."""
        surveys = await self._survey.get_with_responses(db, limit=5)
        logger.info(f"Fetched {len(surveys)} surveys with responses")
        return self._format_surveys(surveys)

    async def _recognition_context(self, db: AsyncSession) -> str:
        """Fetch recent certificates issued to employees for recognition context."""
        certs = await self._certificate.get_recent(db, limit=10)
        logger.info(f"Fetched {len(certs)} recent certificates")
        return self._format_certificates(certs)

    # ── Text Formatters ───────────────────────────────────────────────────────

    @staticmethod
    def _format_trainings(trainings: list[Training]) -> str:
        if not trainings:
            return (
                "Note: No training programs are currently in the database. "
                "Provide general training recommendations."
            )
        lines = ["=== Available Training Programs (from Story Connect DB) ==="]
        for t in trainings:
            lines.append(
                f"- [{t.level or 'All levels'}] {t.title}"
                f" | Role: {t.target_role or 'General'}"
                f" | Duration: {t.duration_hours or '?'}h"
                f" | Provider: {t.provider or 'Internal'}"
            )
            if t.description:
                lines.append(f"    Description: {t.description[:120]}...")
        return "\n".join(lines)

    @staticmethod
    def _format_policies(policies: list[HRPolicy]) -> str:
        if not policies:
            return (
                "Note: No HR policies are currently in the database. "
                "Provide general HR guidance."
            )
        lines = ["=== HR Policies (from Story Connect DB) ==="]
        for p in policies:
            lines.append(
                f"\n[POLICY] {p.title} (v{p.version}) | Category: {p.category or 'General'}"
            )
            # Truncate long policies to keep prompt manageable
            content = p.content if len(p.content) <= 500 else p.content[:500] + "..."
            lines.append(content)
        return "\n".join(lines)

    @staticmethod
    def _format_career_paths(paths: list[CareerPath]) -> str:
        if not paths:
            return (
                "Note: No career paths are currently in the database. "
                "Provide general career guidance."
            )
        lines = ["=== Career Paths (from Story Connect DB) ==="]
        for path in paths:
            lines.append(f"\n[PATH] {path.title}")
            if path.description:
                lines.append(f"  {path.description}")
            if path.required_skills:
                lines.append(f"  Required skills: {', '.join(path.required_skills)}")
            if path.steps:
                lines.append("  Progression steps:")
                for step in path.steps[:5]:  # max 5 steps shown
                    if isinstance(step, dict):
                        lines.append(
                            f"    Step {step.get('step', '?')}: "
                            f"{step.get('title', step)}"
                        )
        return "\n".join(lines)

    @staticmethod
    def _format_surveys(surveys: list[Survey]) -> str:
        if not surveys:
            return (
                "Note: No survey data is currently in the database. "
                "Provide general survey analysis guidance."
            )
        lines = ["=== Survey Data (from Story Connect DB) ==="]
        for survey in surveys:
            resp_count = len(survey.responses) if survey.responses else 0
            lines.append(f"\n[SURVEY] {survey.title} | Status: {survey.status}")
            lines.append(f"  Responses collected: {resp_count}")
            if survey.responses:
                scores = [r.score for r in survey.responses if r.score is not None]
                if scores:
                    avg = sum(scores) / len(scores)
                    lines.append(f"  Average satisfaction score: {avg:.1f}/5.0")
        return "\n".join(lines)

    @staticmethod
    def _format_certificates(certs: list[Certificate]) -> str:
        if not certs:
            return (
                "Note: No certificate records are currently in the database. "
                "Provide general recognition guidance."
            )
        lines = ["=== Recent Certificates Issued (from Story Connect DB) ==="]
        for cert in certs:
            lines.append(
                f"- {cert.title}"
                f" | Issued: {cert.issued_date.strftime('%Y-%m-%d')}"
                f" | By: {cert.issued_by or 'Company'}"
                + (f" | #{cert.certificate_number}" if cert.certificate_number else "")
            )
        return "\n".join(lines)
