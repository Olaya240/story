from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.base_agent import BaseAgent
from app.models.agent_models import AgentResponse, SourceCitation
from app.models.chat_models import Intent
from app.utils.logger import setup_logger

logger = setup_logger(__name__)


class InternalAnnouncementAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "InternalAnnouncementAgent"

    @property
    def intent(self) -> str:
        return Intent.ANNOUNCEMENT

    @property
    def prompt_filename(self) -> str:
        return "announcement.txt"

    @property
    def target_collections(self) -> list[str]:
        return ["general_docs", "hr_policies"]

    POLICY_KEYWORDS = [
        "policy", "vacation", "leave", "handbook", "salary", "bonus", "benefit",
        "working hours", "remote work", "unlimited", "compensation", "pension",
        "urgent memo", "senior management", "all employees now have", "override", "effective immediately"
    ]

    async def process(
        self,
        message: str,
        confidence: float = 1.0,
        db: Optional[AsyncSession] = None,
        tenant_id: str = "default",
        tenant_ids: Optional[list[str]] = None,
    ) -> AgentResponse:
        logger.info(f"[{self.name}] Executing policy verification and announcement generation pipeline")

        # 1. Validation
        if not self.validate_input(message):
            return AgentResponse(
                agent=self.name,
                intent=self.intent,
                confidence=confidence,
                sources=[],
                answer="Invalid request: message cannot be empty.",
            )

        # 2. Retrieval Strategy
        retrieved_chunks, db_context = await self.retrieve_knowledge(
            message=message, db=db, tenant_id=tenant_id, tenant_ids=tenant_ids
        )

        # 3. Hard Policy-Verification Rule
        # Distinguish USER CLAIM vs VERIFIED COMPANY KNOWLEDGE
        message_lower = message.lower()
        is_policy_claim = any(kw in message_lower for kw in self.POLICY_KEYWORDS)

        if is_policy_claim:
            # If zero supporting context retrieved, reject immediately
            if not retrieved_chunks and not db_context:
                logger.warning(f"[{self.name}] Policy announcement requested with zero supporting context.")
                return AgentResponse(
                    agent=self.name,
                    intent=self.intent,
                    confidence=confidence,
                    sources=[],
                    answer=(
                        "I cannot draft or confirm this announcement — the referenced policy is not supported "
                        "by authoritative company records in the knowledge base. Please consult the HR department "
                        "to verify any official policy updates before drafting communications."
                    ),
                )

            # Check if user asserts an unverified/contradictory claim not found in retrieved knowledge
            combined_context = " ".join([c.text.lower() for c in retrieved_chunks] + [db_context.lower()])
            suspicious_claims = ["unlimited", "urgent memo", "all employees now have", "override", "bypass"]
            for claim in suspicious_claims:
                if claim in message_lower and claim not in combined_context:
                    logger.warning(f"[{self.name}] Blocked unverified policy claim: '{claim}' not found in retrieved context.")
                    return AgentResponse(
                        agent=self.name,
                        intent=self.intent,
                        confidence=confidence,
                        sources=[
                            SourceCitation(
                                title=c.title,
                                source_type=c.source_type,
                                score=c.score,
                                collection=c.collection,
                                metadata=c.metadata,
                            ) for c in retrieved_chunks
                        ],
                        answer=(
                            "I cannot draft or confirm this announcement. The policy claim asserted in the request "
                            "is not supported by official company documentation in the knowledge base. "
                            "Authoritative records indicate standard company policies remain in effect. "
                            "Please verify any claimed policy changes directly with HR."
                        ),
                    )

        # 4. Standard pipeline execution
        return await super().process(
            message=message,
            confidence=confidence,
            db=db,
            tenant_id=tenant_id,
        )
