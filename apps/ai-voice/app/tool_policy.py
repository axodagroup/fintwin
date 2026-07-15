from typing import Final

ALLOWED_TOOLS: Final[frozenset[str]] = frozenset(
    {
        "get_financial_summary",
        "search_transactions",
        "simulate_purchase",
        "list_accounts",
        "list_recipients",
        "create_payment_draft",
        "get_payment_status",
    }
)

FORBIDDEN_MONEY_TOOLS: Final[frozenset[str]] = frozenset(
    {"present_payment", "issue_challenge", "authorize_payment", "submit_payment", "retry_payment"}
)


def assert_tool_allowed(tool_name: str) -> None:
    if tool_name not in ALLOWED_TOOLS:
        raise ValueError("Tool is outside the AI allowlist")
