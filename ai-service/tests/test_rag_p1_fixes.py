import asyncio
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock

# Provide a test-only JWT_SECRET if not already set in the process environment
os.environ.setdefault("JWT_SECRET", "test-only-secret-key-with-at-least-32-chars")

from fastapi import HTTPException
from app.api.knowledge import _resolve_upload_tenant_id, delete_document
from app.api.chat import chat_stream
from app.agents.hr_policy_agent import HRPolicyAgent
from app.models.chat_models import ChatRequest, Intent
from app.services.rag.knowledge_service import KnowledgeService
from app.services.rag.retriever import RetrievedChunk
from app.services.rag.vector_store import VectorStore
from app.utils.security import AuthUser, tenant_scope


class _InMemoryCollection:
    def __init__(self, name: str):
        self.name = name
        self.records: dict[str, tuple[str, dict]] = {}

    def upsert(self, ids, embeddings, documents, metadatas):
        for doc_id, doc, meta in zip(ids, documents, metadatas):
            self.records[doc_id] = (doc, dict(meta))

    def delete(self, where=None):
        if not where:
            return
        to_delete = []
        for doc_id, (_, meta) in self.records.items():
            if all(meta.get(k) == v for k, v in where.items()):
                to_delete.append(doc_id)
        for doc_id in to_delete:
            del self.records[doc_id]

    def query(self, query_embeddings, n_results=5, where=None, include=None):
        docs, metas, dists = [], [], []
        for doc_id, (doc, meta) in self.records.items():
            if where and "tenant_id" in where:
                cond = where["tenant_id"]
                if isinstance(cond, dict) and "$in" in cond:
                    if meta.get("tenant_id") not in cond["$in"]:
                        continue
                elif meta.get("tenant_id") != cond:
                    continue
            docs.append(doc)
            metas.append(meta)
            dists.append(0.1)
        return {
            "documents": [docs[:n_results]],
            "metadatas": [metas[:n_results]],
            "distances": [dists[:n_results]],
        }


class _DummyEmbeddingService:
    def embed_text(self, _text: str):
        return [0.1, 0.2, 0.3]

    def embed_documents(self, texts: list[str]):
        return [[0.1, 0.2, 0.3] for _ in texts]


class _DummyVectorStore(VectorStore):
    def __init__(self):
        self.embedding_service = _DummyEmbeddingService()
        self.collections: dict[str, _InMemoryCollection] = {}

    def get_or_create_collection(self, name: str):
        if name not in self.collections:
            self.collections[name] = _InMemoryCollection(name)
        return self.collections[name]


class RagP1FixesTests(unittest.IsolatedAsyncioTestCase):
    def _make_knowledge_service(self) -> tuple[KnowledgeService, _DummyVectorStore]:
        store = _DummyVectorStore()
        from app.services.rag.retriever import Retriever

        retriever = Retriever(vector_store=store, default_min_score=0.3)
        ks = KnowledgeService(
            vector_store=store,
            retriever=retriever,
            policy_repo=MagicMock(),
            training_repo=MagicMock(),
            career_repo=MagicMock(),
        )
        return ks, store

    # ── 1. Audience & Tenant Scoping ──────────────────────────────────────────

    def test_upload_audience_enforces_restricted_hr_admin_tenant(self):
        self.assertEqual(
            _resolve_upload_tenant_id("default", {"audience": "HR_ADMIN", "is_published": False}),
            "restricted:hr_admin",
        )
        self.assertEqual(
            _resolve_upload_tenant_id("default", {"is_published": False}),
            "restricted:hr_admin",
        )
        self.assertEqual(
            _resolve_upload_tenant_id("default", {"audience": "ALL", "is_published": True}),
            "default",
        )

    async def test_employee_cannot_retrieve_restricted_hr_admin_or_other_dept_docs(self):
        ks, store = self._make_knowledge_service()
        ks.upload_document(
            title="Public Leave Policy",
            content="Employees receive 30 days of annual leave.",
            source_type="hr_policy",
            tenant_id="default",
            metadata={"pg_doc_id": "pg-pub", "audience": "ALL"},
        )
        ks.upload_document(
            title="Confidential HR Disciplinary Matrix",
            content="Internal HR only escalation matrix.",
            source_type="hr_policy",
            tenant_id=_resolve_upload_tenant_id("default", {"audience": "HR_ADMIN"}),
            metadata={"pg_doc_id": "pg-hr", "audience": "HR_ADMIN"},
        )
        ks.upload_document(
            title="Spa Department Roster Rules",
            content="Spa opening shift starts at 07:00.",
            source_type="hr_policy",
            tenant_id="dept-spa",
            metadata={"pg_doc_id": "pg-spa"},
        )

        class _EmpSession:
            async def execute(self, *_args, **_kwargs):
                return SimpleNamespace(first=lambda: ("EMPLOYEE", "dept-fb"))

        emp_scopes = await tenant_scope(AuthUser(user_id="emp-1", role="EMPLOYEE"), _EmpSession())
        self.assertNotIn("restricted:hr_admin", emp_scopes)
        self.assertNotIn("dept-spa", emp_scopes)

        emp_results = ks.search(query="policy", collection="hr_policies", tenant_ids=emp_scopes)
        titles = [r.title for r in emp_results.results]
        self.assertIn("Public Leave Policy", titles)
        self.assertNotIn("Confidential HR Disciplinary Matrix", titles)
        self.assertNotIn("Spa Department Roster Rules", titles)

        class _HrSession:
            async def execute(self, *_args, **_kwargs):
                return SimpleNamespace(first=lambda: ("HR_MANAGER", "dept-hr"))

        hr_scopes = await tenant_scope(AuthUser(user_id="hr-1", role="HR_MANAGER"), _HrSession())
        self.assertIsNone(hr_scopes)
        hr_results = ks.search(query="policy", collection="hr_policies", tenant_ids=hr_scopes)
        hr_titles = [r.title for r in hr_results.results]
        self.assertIn("Confidential HR Disciplinary Matrix", hr_titles)
        self.assertIn("Spa Department Roster Rules", hr_titles)

    def test_empty_tenant_ids_returns_no_results(self):
        _, store = self._make_knowledge_service()
        self.assertEqual(store.search("hr_policies", "leave", tenant_ids=[]), [])

    async def test_restricted_legacy_default_chunk_never_reaches_employee_llm_context(self):
        ks, store = self._make_knowledge_service()
        # Simulate a legacy chunk indexed under tenant_id='default' without doc_key/pg_doc_id,
        # but carrying restricted audience/unpublished metadata.
        coll = store.get_or_create_collection("hr_policies")
        coll.upsert(
            ids=["legacy_restricted_0"],
            embeddings=[[0.1, 0.2, 0.3]],
            documents=["Confidential executive compensation band."],
            metadatas=[{"title": "Legacy HR Exec Comp", "source_type": "hr_policy", "tenant_id": "default", "audience": "HR_ADMIN", "is_published": False}],
        )

        # Non-privileged employee scope includes 'default', yet must NOT see restricted legacy chunk
        emp_scopes = ["default", "global", "emp-1", "dept-fb"]
        emp_hits = ks.search(query="compensation", collection="hr_policies", tenant_ids=emp_scopes)
        self.assertEqual(emp_hits.total, 0)

        # Privileged HR Manager (tenant_ids=None) CAN retrieve it
        hr_hits = ks.search(query="compensation", collection="hr_policies", tenant_ids=None)
        self.assertEqual(hr_hits.total, 1)
        self.assertEqual(hr_hits.results[0].title, "Legacy HR Exec Comp")

    # ── 2. Deletion & Update Consistency ──────────────────────────────────────

    def test_update_removes_orphaned_chunks_when_document_shrinks_or_changes(self):
        ks, store = self._make_knowledge_service()
        long_text = " ".join([f"word{i}" for i in range(1100)])  # 3 chunks (500 words, 50 overlap)
        res1 = ks.upload_document(
            title="Policy V1",
            content=long_text,
            source_type="hr_policy",
            tenant_id="default",
            metadata={"pg_doc_id": "pg-100"},
        )
        self.assertEqual(res1.chunks_indexed, 3)
        self.assertEqual(len(store.collections["hr_policies"].records), 3)

        # Update same pg_doc_id with shorter content (1 chunk) and new title
        res2 = ks.upload_document(
            title="Policy V2",
            content="Short updated policy content.",
            source_type="hr_policy",
            tenant_id="default",
            metadata={"pg_doc_id": "pg-100"},
        )
        self.assertEqual(res2.chunks_indexed, 1)
        self.assertEqual(len(store.collections["hr_policies"].records), 1)
        only_doc = next(iter(store.collections["hr_policies"].records.values()))
        self.assertEqual(only_doc[0], "Short updated policy content.")

    async def test_delete_removes_target_doc_and_preserves_other_docs(self):
        ks, store = self._make_knowledge_service()
        ks.upload_document(
            title="Doc To Delete",
            content="Obsolete policy text.",
            source_type="hr_policy",
            tenant_id="default",
            metadata={"pg_doc_id": "pg-del"},
        )
        ks.upload_document(
            title="Doc To Keep",
            content="Active policy text.",
            source_type="hr_policy",
            tenant_id="default",
            metadata={"pg_doc_id": "pg-keep"},
        )

        resp = await delete_document(
            doc_id="pg-del",
            title="Doc To Delete",
            source_type="hr_policy",
            tenant_id="default",
            current_user=AuthUser(user_id="hr-1", role="HR_MANAGER"),
            knowledge_service=ks,
        )
        self.assertIn("hr_policies", resp.deleted_collections)
        remaining = [meta["pg_doc_id"] for _, meta in store.collections["hr_policies"].records.values()]
        self.assertEqual(remaining, ["pg-keep"])

    # ── 3. chat_stream Security & Grounding Consistency ───────────────────────

    async def test_chat_stream_refuses_unsupported_policy_without_calling_ollama(self):
        ollama_mock = MagicMock()
        ollama_mock.generate_stream.side_effect = AssertionError("Ollama must not be called when grounding fails")

        retriever_mock = MagicMock()
        retriever_mock.retrieve.return_value = []
        context_mock = MagicMock()

        async def _empty_ctx(**_kwargs):
            return ""

        context_mock.get_context = _empty_ctx
        prompt_mock = MagicMock()

        agent = HRPolicyAgent(
            ollama_service=ollama_mock,
            retriever=retriever_mock,
            context_service=context_mock,
            prompt_loader=prompt_mock,
        )
        chat_service = SimpleNamespace(
            _classifier=SimpleNamespace(classify=lambda _m: (Intent.HR_POLICY, 0.95)),
            _registry=SimpleNamespace(select_agent=lambda _i: agent),
        )

        class _EmpSession:
            async def execute(self, *_args, **_kwargs):
                return SimpleNamespace(first=lambda: ("EMPLOYEE", "dept-fb"))

        http_req = SimpleNamespace(is_disconnected=self._never_disconnected)
        streaming_res = await chat_stream(
            request=ChatRequest(message="What is the company pet policy?"),
            http_request=http_req,
            current_user=AuthUser(user_id="emp-1", role="EMPLOYEE"),
            db=_EmpSession(),
            chat_service=chat_service,
        )

        events = []
        async for chunk in streaming_res.body_iterator:
            events.append(chunk)

        joined = "".join(events)
        self.assertIn("I couldn't find this information in the company knowledge base.", joined)
        self.assertIn("data: [DONE]", joined)
        ollama_mock.generate_stream.assert_not_called()

    async def test_chat_stream_includes_collection_in_sources_and_handles_timeout(self):
        ollama_mock = MagicMock()
        ollama_mock.generate_stream.return_value = iter(["Hello ", "world"])
        chunk = RetrievedChunk(
            text="Annual leave is 30 days.",
            source_type="hr_policy",
            title="Leave Policy",
            score=0.88,
            collection="hr_policies",
            metadata={"pg_doc_id": "pg-1"},
        )
        retriever_mock = MagicMock()
        retriever_mock.retrieve.return_value = [chunk]
        context_mock = MagicMock()

        async def _empty_ctx(**_kwargs):
            return ""

        context_mock.get_context = _empty_ctx
        prompt_mock = MagicMock()
        prompt_mock.render.return_value = "rendered prompt"

        agent = HRPolicyAgent(
            ollama_service=ollama_mock,
            retriever=retriever_mock,
            context_service=context_mock,
            prompt_loader=prompt_mock,
        )
        chat_service = SimpleNamespace(
            _classifier=SimpleNamespace(classify=lambda _m: (Intent.HR_POLICY, 0.95)),
            _registry=SimpleNamespace(select_agent=lambda _i: agent),
        )

        class _EmpSession:
            async def execute(self, *_args, **_kwargs):
                return SimpleNamespace(first=lambda: ("EMPLOYEE", "dept-fb"))

        http_req = SimpleNamespace(is_disconnected=self._never_disconnected)
        streaming_res = await chat_stream(
            request=ChatRequest(message="What is the annual leave policy?"),
            http_request=http_req,
            current_user=AuthUser(user_id="emp-1", role="EMPLOYEE"),
            db=_EmpSession(),
            chat_service=chat_service,
        )

        events = [e async for e in streaming_res.body_iterator]
        done_line = [e for e in events if e.startswith("data: [DONE]")][0]
        payload = json.loads(done_line[len("data: [DONE]") :].strip())
        self.assertEqual(payload["sources"][0]["collection"], "hr_policies")
        self.assertEqual(payload["sources"][0]["title"], "Leave Policy")

        # Verify TimeoutError yields __ERROR__ cleanly
        ollama_mock.generate_stream.side_effect = TimeoutError("timed out")
        streaming_res_to = await chat_stream(
            request=ChatRequest(message="What is the annual leave policy?"),
            http_request=http_req,
            current_user=AuthUser(user_id="emp-1", role="EMPLOYEE"),
            db=_EmpSession(),
            chat_service=chat_service,
        )
        events_to = [e async for e in streaming_res_to.body_iterator]
        self.assertTrue(any("__ERROR__:The AI model took too long to respond." in e for e in events_to))

    @staticmethod
    async def _never_disconnected():
        return False


if __name__ == "__main__":
    unittest.main()
