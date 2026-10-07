import ast
from pathlib import Path
import unittest


SECURITY_SOURCE = Path(__file__).parents[1] / "app" / "utils" / "security.py"


class SecurityContractTests(unittest.TestCase):
    def test_auth_requires_token_version_and_reads_authoritative_user_role(self):
        source = SECURITY_SOURCE.read_text(encoding="utf-8")
        tree = ast.parse(source)
        self.assertIn('options={"require": ["sub", "exp", "ver"]}', source)
        self.assertIn('SELECT "tokenVersion", role FROM "User" WHERE "employeeId" = :employee_id', source)
        self.assertIn("account[0] != token_version", source)
        self.assertIn("role=str(account[1]).upper()", source)
        self.assertNotIn('payload.get("role"', source)
        self.assertTrue(any(isinstance(node, (ast.AsyncFunctionDef, ast.FunctionDef)) and node.name == "get_current_user" for node in ast.walk(tree)))

    def test_auth_fails_closed_when_database_is_unavailable(self):
        source = SECURITY_SOURCE.read_text(encoding="utf-8")
        self.assertIn("if db is None:", source)
        self.assertIn("status.HTTP_503_SERVICE_UNAVAILABLE", source)


if __name__ == "__main__":
    unittest.main()
