import { createHash } from "node:crypto";
import type {
  AuthorizationSession,
  OpenBankingProvider,
  Page,
  ProviderAccount,
  ProviderBalance,
  ProviderContext,
  ProviderGrant,
  ProviderPaymentInput,
  ProviderPaymentStatus,
  ProviderRecipient,
  ProviderTransaction,
  SubmissionResult,
} from "@fintwin/contracts";

export const mockInstitutions = ["ubl", "meezan", "hbl", "jazzcash", "easypaisa"] as const;

export class MockProvider implements OpenBankingProvider {
  private readonly submissions = new Map<string, SubmissionResult>();
  private forceAmbiguousTimeout = false;

  setAmbiguousTimeout(enabled: boolean): void {
    this.forceAmbiguousTimeout = enabled;
  }

  async createAuthorizationSession(input: {
    userRef: string;
    requestedScopes: string[];
    callbackUrl: string;
    state: string;
  }): Promise<AuthorizationSession> {
    const externalSessionId = `mock_auth_${stableId(input.userRef + input.state)}`;
    return {
      externalSessionId,
      authorizationUrl: `http://mock-provider.local/consent/${externalSessionId}`,
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    };
  }

  async exchangeAuthorizationCode(input: {
    externalSessionId: string;
    code: string;
    callbackUrl: string;
  }): Promise<ProviderGrant> {
    return {
      externalConsentId: `mock_consent_${stableId(input.externalSessionId)}`,
      grantedScopes: ["accounts", "balances", "transactions", "recipients", "payments"],
      expiresAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
      encryptedTokenMaterial: `mock-only:${stableId(input.code)}`,
    };
  }

  async revokeGrant(_context: ProviderContext): Promise<void> {}

  async listAccounts(_context: ProviderContext, cursor?: string): Promise<Page<ProviderAccount>> {
    const start = Number(cursor ?? 0);
    const accounts = mockInstitutions.map((institutionId, index) => ({
      providerAccountId: `${institutionId}_account_1`,
      institutionId,
      type: index > 2 ? "WALLET" as const : index === 1 ? "SAVINGS" as const : "CURRENT" as const,
      nativeCurrency: "PKR",
      maskedIdentifier: `****${String(1100 + index)}`,
      displayName: `${institutionId.toUpperCase()} ${index > 2 ? "Wallet" : "Account"}`,
    }));
    const pageSize = 2;
    const items = accounts.slice(start, start + pageSize);
    const next = start + pageSize;
    return { items, nextCursor: next < accounts.length ? String(next) : null };
  }

  async listBalances(_context: ProviderContext): Promise<ProviderBalance[]> {
    const now = new Date().toISOString();
    return mockInstitutions.map((institutionId, index) => ({
      providerAccountId: `${institutionId}_account_1`,
      amountMinor: String((index + 1) * 125_000),
      currency: "PKR",
      providerAsOf: now,
    }));
  }

  async listTransactions(
    _context: ProviderContext,
    providerAccountId: string,
    _cursor?: string,
  ): Promise<Page<ProviderTransaction>> {
    return {
      items: [{
        providerTransactionKey: `${providerAccountId}_tx_1`,
        providerAccountId,
        revision: 1,
        status: "BOOKED",
        amountMinor: "-12500",
        currency: "PKR",
        description: "Demo electricity bill - untrusted provider text",
        occurredAt: "2026-07-14T10:00:00Z",
      }],
      nextCursor: null,
    };
  }

  async listRecipients(_context: ProviderContext): Promise<ProviderRecipient[]> {
    return [{ providerRecipientId: "mock_recipient_lesco", displayName: "LESCO", maskedAccount: "****7788", currency: "PKR" }];
  }

  async submitPayment(input: ProviderPaymentInput, providerIdempotencyKey: string): Promise<SubmissionResult> {
    const existing = this.submissions.get(providerIdempotencyKey);
    if (existing) return existing;

    const result: SubmissionResult = this.forceAmbiguousTimeout
      ? { outcome: "SUBMISSION_UNKNOWN", reconciliationKey: providerIdempotencyKey }
      : {
          outcome: "ACCEPTED",
          providerReference: `mock_payment_${stableId(input.paymentIntentId + providerIdempotencyKey)}`,
          providerStatus: "ACCEPTED",
        };
    this.submissions.set(providerIdempotencyKey, result);
    return result;
  }

  async getPaymentStatus(providerReference: string): Promise<ProviderPaymentStatus> {
    return { providerReference, status: "SETTLED", observedAt: new Date().toISOString() };
  }
}

function stableId(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 20);
}
