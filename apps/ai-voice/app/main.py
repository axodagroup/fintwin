from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field

from .tool_policy import ALLOWED_TOOLS, assert_tool_allowed

app = FastAPI(title="FinPilot AI and Voice", version="0.1.0")


class ToolPlan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tool: Literal[
        "get_financial_summary",
        "search_transactions",
        "simulate_purchase",
        "list_accounts",
        "list_recipients",
        "create_payment_draft",
        "get_payment_status",
    ]
    arguments: dict[str, str] = Field(default_factory=dict)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "finpilot-ai-voice"}


@app.post("/internal/v1/tool-plans/validate")
def validate_tool_plan(plan: ToolPlan) -> dict[str, object]:
    # The Core still authorizes every invocation using a short-lived ToolGrant.
    assert_tool_allowed(plan.tool)
    return {"valid": True, "tool": plan.tool, "allowlist_size": len(ALLOWED_TOOLS)}
