import unittest

from app.tool_policy import ALLOWED_TOOLS, FORBIDDEN_MONEY_TOOLS, assert_tool_allowed


class ToolPolicyTest(unittest.TestCase):
    def test_ai_can_create_only_a_draft(self) -> None:
        self.assertIn("create_payment_draft", ALLOWED_TOOLS)
        self.assertTrue(ALLOWED_TOOLS.isdisjoint(FORBIDDEN_MONEY_TOOLS))

    def test_authorize_and_submit_are_rejected(self) -> None:
        for tool in ("authorize_payment", "submit_payment"):
            with self.assertRaises(ValueError):
                assert_tool_allowed(tool)


if __name__ == "__main__":
    unittest.main()
