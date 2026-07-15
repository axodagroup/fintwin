export type ProviderErrorCode =
  | "AUTH_REQUIRED"
  | "RATE_LIMITED"
  | "TEMPORARY_UNAVAILABLE"
  | "INVALID_RESPONSE"
  | "PERMANENT_REJECTION"
  | "SUBMISSION_UNKNOWN"
  | "NOT_SUPPORTED";

export class ProviderError extends Error {
  constructor(
    public readonly code: ProviderErrorCode,
    message: string,
    public readonly retryable = false,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface ProviderContext {
  connectionId: string;
  providerGrantRef: string;
}

export interface AuthorizationSession {
  externalSessionId: string;
  authorizationUrl: string;
  expiresAt: string;
}

export interface ProviderGrant {
  externalConsentId: string;
  grantedScopes: string[];
  expiresAt: string;
  encryptedTokenMaterial: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ProviderAccount {
  providerAccountId: string;
  institutionId: string;
  type: "CURRENT" | "SAVINGS" | "WALLET" | "CREDIT";
  nativeCurrency: string;
  maskedIdentifier: string;
  displayName: string;
}

export interface ProviderBalance {
  providerAccountId: string;
  amountMinor: string;
  currency: string;
  providerAsOf: string;
}

export interface ProviderTransaction {
  providerTransactionKey: string;
  providerAccountId: string;
  revision: number;
  status: "PENDING" | "BOOKED" | "REVERSED" | "DELETED";
  amountMinor: string;
  currency: string;
  description: string;
  occurredAt: string;
  supersedesKey?: string;
}

export interface ProviderRecipient {
  providerRecipientId: string;
  displayName: string;
  maskedAccount: string;
  currency: string;
}

export interface ProviderPaymentInput {
  paymentIntentId: string;
  intentVersion: number;
  sourceProviderAccountId: string;
  providerRecipientId: string;
  amountMinor: string;
  currency: string;
  purpose: string | null;
}

export type SubmissionResult =
  | { outcome: "ACCEPTED"; providerReference: string; providerStatus: string }
  | { outcome: "REJECTED"; rejectionCode: string }
  | { outcome: "SUBMISSION_UNKNOWN"; reconciliationKey: string };

export interface ProviderPaymentStatus {
  providerReference: string;
  status: "ACCEPTED" | "SETTLED" | "FAILED" | "REVERSED" | "UNKNOWN";
  observedAt: string;
}

export interface OpenBankingProvider {
  createAuthorizationSession(input: {
    userRef: string;
    requestedScopes: string[];
    callbackUrl: string;
    state: string;
  }): Promise<AuthorizationSession>;
  exchangeAuthorizationCode(input: {
    externalSessionId: string;
    code: string;
    callbackUrl: string;
  }): Promise<ProviderGrant>;
  revokeGrant(context: ProviderContext): Promise<void>;
  listAccounts(context: ProviderContext, cursor?: string): Promise<Page<ProviderAccount>>;
  listBalances(context: ProviderContext): Promise<ProviderBalance[]>;
  listTransactions(
    context: ProviderContext,
    providerAccountId: string,
    cursor?: string,
  ): Promise<Page<ProviderTransaction>>;
  listRecipients(context: ProviderContext): Promise<ProviderRecipient[]>;
  submitPayment(input: ProviderPaymentInput, providerIdempotencyKey: string): Promise<SubmissionResult>;
  getPaymentStatus(providerReference: string): Promise<ProviderPaymentStatus>;
}
