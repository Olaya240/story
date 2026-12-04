"""
api/chat.py — FastAPI router for the /chat endpoint.

Delegates incoming chat messages to ChatService multi-agent orchestrator and
returns structured AgentResponse JSON containing agent metadata, citations, and answer.
"""

import asyncio
import json
from typing import AsyncGenerator, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from uuid import uuid4

from app.db.database import get_db
from app.dependencies import get_chat_service
from app.models.agent_models import AgentResponse
from app.models.chat_models import ChatRequest
from app.services.chat_service import ChatService
from app.utils.logger import setup_logger
from app.utils.security import AuthUser, get_current_user, tenant_scope

logger = setup_logger(__name__)
router = APIRouter()


@router.post(
    "/chat",
    response_model=AgentResponse,
    status_code=status.HTTP_200_OK,
    summary="Chat with Story Connect Multi-Agent System",
    description=(
        "Send a message to Story Connect AI. The system automatically detects intent, "
        "selects the specialized AI Agent, performs RAG knowledge retrieval, and returns "
        "a structured JSON response with agent metadata and source citations.\n\n"
        "**Specialized Agents:**\n"
        "- `HRPolicyAgent` (`HR_POLICY`)\n"
        "- `TrainingRecommendationAgent` (`TRAINING_RECOMMENDATION`)\n"
        "- `CareerAdvisorAgent` (`CAREER_ADVICE`)\n"
        "- `SurveyAnalyticsAgent` (`SURVEY_ANALYSIS`)\n"
        "- `RecognitionGeneratorAgent` (`RECOGNITION`)\n"
        "- `InternalAnnouncementAgent` (`ANNOUNCEMENT`)\n"
        "- `DocumentAssistantAgent` (`PDF_SUMMARY`)\n"
        "- `GeneralAgent` (`GENERAL_CHAT`)\n"
    ),
    responses={
        200: {"description": "Structured AgentResponse JSON with citations"},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
        503: {"description": "Ollama service unavailable"},
        504: {"description": "AI model response timed out"},
        500: {"description": "Internal server error"},
    },
)
async def chat(
    request: ChatRequest,
    current_user: AuthUser = Depends(get_current_user),
    db: Optional[AsyncSession] = Depends(get_db),
    chat_service: ChatService = Depends(get_chat_service),
) -> AgentResponse:
    """
    Multi-Agent execution endpoint. Requires valid JWT authentication.
    """
    logger.info(f"POST /chat | user={current_user.user_id} role={current_user.role} | message={len(request.message)} chars")

    try:
        if db is None:
            raise HTTPException(status_code=503, detail="Conversation storage is unavailable")
        identity = await db.execute(
            text('SELECT id FROM "User" WHERE "employeeId" = :employee_id'),
            {"employee_id": current_user.user_id},
        )
        user_id = identity.scalar_one_or_none()
        if not user_id:
            raise HTTPException(status_code=401, detail="Authenticated account was not found")

        conversation_id = request.conversation_id
        if conversation_id:
            owned = await db.execute(
                text('SELECT id FROM "Conversation" WHERE id = :id AND "userId" = :user_id'),
                {"id": conversation_id, "user_id": user_id},
            )
            if not owned.scalar_one_or_none():
                raise HTTPException(status_code=404, detail="Conversation not found")
        else:
            conversation_id = str(uuid4())
            await db.execute(
                text('INSERT INTO "Conversation" (id, title, "userId", "createdAt", "updatedAt") VALUES (:id, :title, :user_id, NOW(), NOW())'),
                {"id": conversation_id, "title": request.message[:80], "user_id": user_id},
            )

        response = await chat_service.process_message(
            message=request.message,
            db=db,
            tenant_ids=await tenant_scope(current_user, db),
        )
        for role, content in (("user", request.message), ("ai", response.answer)):
            await db.execute(
                text('INSERT INTO "ChatMessage" (id, role, content, "conversationId", "createdAt") VALUES (:id, :role, :content, :conversation_id, NOW())'),
                {"id": str(uuid4()), "role": role, "content": content, "conversation_id": conversation_id},
            )
        await db.execute(
            text('UPDATE "Conversation" SET "updatedAt" = NOW() WHERE id = :id'),
            {"id": conversation_id},
        )
        response.conversation_id = conversation_id
        return response

    except ConnectionError as exc:
        logger.error(f"Ollama connection error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The AI service is temporarily unavailable. "
                "Please ensure Ollama is running (`ollama serve`) and try again."
            ),
        )

    except TimeoutError as exc:
        logger.error(f"Ollama timeout: {exc}")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="The AI model took too long to respond. Please try again.",
        )

    except RuntimeError as exc:
        logger.error(f"Runtime error in multi-agent pipeline: {exc}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while processing your request.",
        )


@router.post(
    "/chat/stream",
    summary="Chat with Story Connect AI (streaming)",
    description=(
        "Stream tokens from Story Connect AI as they are generated.\n\n"
        "Uses Server-Sent Events (SSE). Each event is `data: <token>\\n\\n`.\n"
        "The final event is `data: [DONE]\\n\\n` followed by agent metadata JSON."
    ),
    responses={
        200: {"description": "SSE stream of tokens", "content": {"text/event-stream": {}}},
        401: {"description": "Unauthorized: Missing, invalid, or expired JWT token"},
        503: {"description": "Ollama service unavailable"},
    },
)
async def chat_stream(
    request: ChatRequest,
    http_request: Request,
    current_user: AuthUser = Depends(get_current_user),
    db: Optional[AsyncSession] = Depends(get_db),
    chat_service: ChatService = Depends(get_chat_service),
) -> StreamingResponse:
    """
    SSE streaming endpoint — yields tokens as Ollama generates them.
    Requires valid JWT authentication.
    """
    logger.info(f"POST /chat/stream | user={current_user.user_id} role={current_user.role} | message={len(request.message)} chars")

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            # Step 1: Intent classification + input validation
            intent, confidence = chat_service._classifier.classify(request.message)
            agent = chat_service._registry.select_agent(intent)

            if not agent.validate_input(request.message):
                err_msg = "Invalid request: message cannot be empty."
                yield f"data: {err_msg}\n\n"
                meta = {
                    "agent": agent.name,
                    "intent": intent,
                    "confidence": confidence,
                    "answer": err_msg,
                    "sources": [],
                }
                yield f"data: [DONE]{json.dumps(meta)}\n\n"
                return

            # Step 2: Retrieve knowledge (RAG + DB context) with server-derived tenant scope
            retrieved_chunks, db_context = await agent.retrieve_knowledge(
                message=request.message, db=db,
                tenant_ids=await tenant_scope(current_user, db),
            )

            # Step 2b: Enforce deterministic grounding refusal before calling LLM
            if agent.requires_grounding and not retrieved_chunks and not db_context:
                refusal = "I couldn't find this information in the company knowledge base."
                logger.info(f"[{agent.name}] Zero relevant context found for grounded streaming agent. Returning controlled refusal.")
                yield f"data: {refusal}\n\n"
                meta = {
                    "agent": agent.name,
                    "intent": intent,
                    "confidence": confidence,
                    "answer": refusal,
                    "sources": [],
                }
                yield f"data: [DONE]{json.dumps(meta)}\n\n"
                return

            # Step 3: Assemble prompt
            from app.models.agent_models import SourceCitation
            context_parts = []
            citations = []

            if retrieved_chunks:
                context_parts.append("=== KNOWLEDGE CHUNKS ===")
                for chunk in retrieved_chunks:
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

            if db_context:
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

            full_context = "\n\n".join(context_parts) if context_parts else "No relevant context found."
            prompt = agent.prompt_loader.render(
                filename=agent.prompt_filename,
                context=full_context,
                question=request.message,
            )

            # Step 4: Stream Ollama tokens in a thread (non-blocking)
            token_queue: asyncio.Queue[str | None] = asyncio.Queue()
            loop = asyncio.get_event_loop()

            def _stream_to_queue():
                try:
                    for token in agent.ollama.generate_stream(prompt=prompt, system_prompt=""):
                        loop.call_soon_threadsafe(token_queue.put_nowait, token)
                except ConnectionError:
                    loop.call_soon_threadsafe(token_queue.put_nowait, "__OFFLINE__")
                except TimeoutError:
                    loop.call_soon_threadsafe(token_queue.put_nowait, "__ERROR__:The AI model took too long to respond. Please try again.")
                except Exception as exc:
                    loop.call_soon_threadsafe(token_queue.put_nowait, f"__ERROR__:{exc}")
                finally:
                    loop.call_soon_threadsafe(token_queue.put_nowait, None)  # sentinel

            import threading
            thread = threading.Thread(target=_stream_to_queue, daemon=True)
            thread.start()

            full_answer = ""
            while True:
                if await http_request.is_disconnected():
                    logger.info(f"Client disconnected during /chat/stream for user={current_user.user_id}")
                    return
                token = await token_queue.get()
                if token is None:  # stream finished
                    break
                if token == "__OFFLINE__":
                    yield "data: __OFFLINE__\n\n"
                    return
                if isinstance(token, str) and token.startswith("__ERROR__:"):
                    error_msg = token[len("__ERROR__:"):]
                    yield f"data: __ERROR__:{error_msg}\n\n"
                    return
                full_answer += token
                # Escape newlines in SSE data field
                safe_token = token.replace("\n", "\\n")
                yield f"data: {safe_token}\n\n"

            # Step 5: Send metadata in final DONE event
            meta = {
                "agent": agent.name,
                "intent": intent,
                "confidence": confidence,
                "answer": full_answer,
                "sources": [
                    {
                        "title": c.title,
                        "source_type": c.source_type,
                        "score": c.score,
                        "collection": c.collection,
                    }
                    for c in citations
                ],
            }
            yield f"data: [DONE]{json.dumps(meta)}\n\n"

        except ConnectionError:
            yield "data: __OFFLINE__\n\n"
        except TimeoutError:
            yield "data: __ERROR__:The AI model took too long to respond. Please try again.\n\n"
        except Exception as exc:
            logger.error(f"Stream error: {exc}")
            yield f"data: __ERROR__:{str(exc)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
