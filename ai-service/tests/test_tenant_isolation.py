import asyncio
import unittest

from app.services.rag.vector_store import VectorStore
from app.utils.security import AuthUser, tenant_scope


class _Embeddings:
    def embed_text(self, _text):
        return [0.1, 0.2]


class _Collection:
    def __init__(self):
        self.where = None

    def query(self, **kwargs):
        self.where = kwargs["where"]
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}


class TenantIsolationTests(unittest.IsolatedAsyncioTestCase):
    async def test_search_uses_only_server_derived_tenant_scopes(self):
        store = VectorStore.__new__(VectorStore)
        store.embedding_service = _Embeddings()
        collection = _Collection()
        store.get_or_create_collection = lambda _name: collection

        store.search("secret marker", "general_docs", tenant_ids=["employee-a", "department-a", "default", "global"])

        self.assertEqual(
            collection.where,
            {"tenant_id": {"$in": ["employee-a", "department-a", "default", "global"]}},
        )
        self.assertNotIn("department-b", str(collection.where))

    async def test_employee_scope_uses_authenticated_identity_and_db_department(self):
        class Result:
            def first(self):
                return ("EMPLOYEE", "department-a")

        class Session:
            async def execute(self, *_args, **_kwargs):
                return Result()

        scopes = await tenant_scope(AuthUser(user_id="employee-a", role="EMPLOYEE"), Session())
        self.assertEqual(set(scopes), {"default", "global", "employee-a", "department-a"})
        self.assertNotIn("department-b", scopes)

    async def test_privileged_scope_is_derived_from_database_role(self):
        class Result:
            def first(self):
                return ("HR_MANAGER", "department-a")

        class Session:
            async def execute(self, *_args, **_kwargs):
                return Result()

        self.assertIsNone(await tenant_scope(AuthUser(user_id="employee-a", role="EMPLOYEE"), Session()))


if __name__ == "__main__":
    unittest.main()
