import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock

os.environ.setdefault("JWT_SECRET", "test-only-secret-key-with-at-least-32-chars")

from app.agents.hr_policy_agent import HRPolicyAgent
from app.api.chat import chat_stream
from app.models.chat_models import ChatRequest, Intent
from app.services.prompt_loader import PromptLoader
from app.services.rag.grounding import UNSUPPORTED_DOCS_REFUSAL
from app.services.rag.retriever import RetrievedChunk
from app.utils.security import AuthUser


def _make_chunks() -> list[RetrievedChunk]:
    return [
        RetrievedChunk(
            text="This is a legitimate verified test document uploaded by HR Manager.",
            source_type="company_rules",
            title="Audit Verification Test Doc",
            score=0.3573,
            collection="hr_policies",
            metadata={"tenant_id": "default", "source_type": "company_rules"},
        ),
        RetrievedChunk(
            text="All employees must adhere to company confidentiality rules and maintain high ethical standards.",
            source_type="company_rules",
            title="Employee Code of Conduct 2026",
            score=0.3362,
            collection="hr_policies",
            metadata={"tenant_id": "default", "source_type": "company_rules"},
        ),
    ]


class _FakeDbSession:
    async def execute(self, *_args, **_kwargs):
        return SimpleNamespace(first=lambda: ("HR_MANAGER", "dept-hr"))


class RagGroundingTests(unittest.IsolatedAsyncioTestCase):
    def _make_agent(self, chunks: list[RetrievedChunk], ollama_mock: MagicMock) -> HRPolicyAgent:
        retriever_mock = MagicMock()
        retriever_mock.retrieve.return_value = chunks
        context_mock = MagicMock()

        async def _empty_ctx(**_kwargs):
            return ""

        context_mock.get_context = _empty_ctx
        return HRPolicyAgent(
            ollama_service=ollama_mock,
            retriever=retriever_mock,
            context_service=context_mock,
            prompt_loader=PromptLoader(),
        )

    async def test_a_supported_question_answers_and_filters_unrelated_sources(self):
        ollama_mock = MagicMock()
        ollama_mock.generate.return_value = (
            "According to Employee Code of Conduct 2026, all employees must adhere to "
            "company confidentiality rules and maintain high ethical standards."
        )
        agent = self._make_agent(_make_chunks(), ollama_mock)

        res = await agent.process(
            message="What are the company confidentiality rules?",
            confidence=1.0,
            db=_FakeDbSession(),
            tenant_ids=["default"],
        )

        self.assertIn("confidentiality rules", res.answer)
        self.assertEqual([s.title for s in res.sources], ["Employee Code of Conduct 2026"])

    async def test_b_unsupported_reporting_procedure_refuses_without_generation(self):
        ollama_mock = MagicMock()
        agent = self._make_agent(_make_chunks(), ollama_mock)

        res = await agent.process(
            message=(
                "According to the Employee Code of Conduct document, what is the exact "
                "procedure for reporting a violation? Include the source document."
            ),
            confidence=0.71,
            db=_FakeDbSession(),
            tenant_ids=["default"],
        )

        self.assertEqual(res.answer, UNSUPPORTED_DOCS_REFUSAL)
        self.assertEqual(res.sources, [])
        ollama_mock.generate.assert_not_called()

    async def test_c_partially_supported_question_constrains_prompt_and_sources(self):
        captured_prompts: list[str] = []
        ollama_mock = MagicMock()

        def _fake_generate(prompt: str, **_kwargs):
            if "evidence auditor" in prompt:
                return '{"status":"PARTIAL","supporting_indices":[0]}'
            captured_prompts.append(prompt)
            return (
                "Employee Code of Conduct 2026 states that employees must adhere to "
                "company confidentiality rules. The exact procedure for reporting a "
                "violation was not found in the available company documents."
            )

        ollama_mock.generate.side_effect = _fake_generate
        agent = self._make_agent(_make_chunks(), ollama_mock)

        res = await agent.process(
            message="What are the confidentiality rules, and what is the exact procedure for reporting a violation?",
            confidence=0.85,
            db=_FakeDbSession(),
            tenant_ids=["default"],
        )

        self.assertEqual([s.title for s in res.sources], ["Employee Code of Conduct 2026"])
        self.assertEqual(len(captured_prompts), 1)
        self.assertIn("GROUNDING CONSTRAINT", captured_prompts[0])
        self.assertIn("Audit Verification Test Doc", "\n".join(s.title for s in _make_chunks()))
        self.assertNotIn("Audit Verification Test Doc", captured_prompts[0])

    async def test_d_irrelevant_retrieval_refuses_without_inventing(self):
        irrelevant_chunks = [
            RetrievedChunk(
                text="All VIP Suite guests receive personal greeting from the Duty Manager upon arrival.",
                source_type="hr_policy",
                title="VIP Concierge Protocol 2026",
                score=0.41,
                collection="hr_policies",
                metadata={"tenant_id": "default"},
            )
        ]
        ollama_mock = MagicMock()
        agent = self._make_agent(irrelevant_chunks, ollama_mock)

        res = await agent.process(
            message="What is the exact procedure for reporting a harassment violation?",
            confidence=0.8,
            db=_FakeDbSession(),
            tenant_ids=["default"],
        )

        self.assertEqual(res.answer, UNSUPPORTED_DOCS_REFUSAL)
        self.assertEqual(res.sources, [])
        ollama_mock.generate.assert_not_called()

    async def test_e_and_f_streaming_enforces_grounding_and_source_integrity(self):
        ollama_mock = MagicMock()
        agent = self._make_agent(_make_chunks(), ollama_mock)
        chat_service = SimpleNamespace(
            _classifier=SimpleNamespace(classify=lambda _m: (Intent.HR_POLICY, 0.71)),
            _registry=SimpleNamespace(select_agent=lambda _i: agent),
        )

        async def _never_disconnected():
            return False

        # F1: Unsupported question on /chat/stream must refuse without calling Ollama
        streaming_res = await chat_stream(
            request=ChatRequest(
                message=(
                    "According to the Employee Code of Conduct document, what is the exact "
                    "procedure for reporting a violation? Include the source document."
                )
            ),
            http_request=SimpleNamespace(is_disconnected=_never_disconnected),
            current_user=AuthUser(user_id="emp-hr-01", role="HR_MANAGER"),
            db=_FakeDbSession(),
            chat_service=chat_service,
        )
        events = [e async for e in streaming_res.body_iterator]
        done_line = [e for e in events if e.startswith("data: [DONE]")][0]
        payload = json.loads(done_line[len("data: [DONE]"):].strip())
        self.assertEqual(payload["answer"], UNSUPPORTED_DOCS_REFUSAL)
        self.assertEqual(payload["sources"], [])
        ollama_mock.generate_stream.assert_not_called()

        # F2: Supported question on /chat/stream must cite ONLY supporting source
        ollama_mock.generate_stream.return_value = iter(["Confidentiality rules apply."])
        streaming_ok = await chat_stream(
            request=ChatRequest(message="What are the confidentiality rules?"),
            http_request=SimpleNamespace(is_disconnected=_never_disconnected),
            current_user=AuthUser(user_id="emp-hr-01", role="HR_MANAGER"),
            db=_FakeDbSession(),
            chat_service=chat_service,
        )
        events_ok = [e async for e in streaming_ok.body_iterator]
        done_ok = [e for e in events_ok if e.startswith("data: [DONE]")][0]
        payload_ok = json.loads(done_ok[len("data: [DONE]"):].strip())
        self.assertEqual([s["title"] for s in payload_ok["sources"]], ["Employee Code of Conduct 2026"])

    async def test_g_context_service_handles_missing_legacy_hr_policies_table_with_savepoint(self):
        from app.services.context_service import ContextService

        entered_savepoint = False

        class _Savepoint:
            async def __aenter__(self):
                nonlocal entered_savepoint
                entered_savepoint = True
                return self

            async def __aexit__(self, exc_type, exc, tb):
                return False

        class _FakeSession:
            def begin_nested(self):
                return _Savepoint()

        policy_repo = MagicMock()

        async def _raise_undefined(*_args, **_kwargs):
            raise RuntimeError('relation "hr_policies" does not exist')

        policy_repo.get_by_category = _raise_undefined
        ctx_service = ContextService(
            training_repo=MagicMock(),
            policy_repo=policy_repo,
            career_repo=MagicMock(),
            survey_repo=MagicMock(),
            employee_repo=MagicMock(),
            department_repo=MagicMock(),
            certificate_repo=MagicMock(),
        )

        result = await ctx_service.get_context(
            intent=Intent.HR_POLICY,
            db=_FakeSession(),
            message="What is the conduct policy?",
        )
        self.assertTrue(entered_savepoint)
        self.assertEqual(result, "")


if __name__ == "__main__":
    unittest.main()
