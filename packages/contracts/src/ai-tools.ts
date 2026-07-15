export const aiToolNames = [
  "get_financial_summary",
  "search_transactions",
  "simulate_purchase",
  "list_accounts",
  "list_recipients",
  "create_payment_draft",
  "get_payment_status",
] as const;

export type AiToolName = (typeof aiToolNames)[number];

export interface ToolGrant {
  sub: string;
  aud: "ai-tools";
  sessionId: string;
  allowedTools: AiToolName[];
  limits: {
    maxRows: number;
    maxDateRangeDays: number;
    maxDraftAmountMinor: string;
  };
  dataGrantVersion: number;
  expiresAtEpochSeconds: number;
}
