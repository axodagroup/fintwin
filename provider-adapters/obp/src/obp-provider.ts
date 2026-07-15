import {
  ProviderError,
  type AuthorizationSession,
  type OpenBankingProvider,
  type Page,
  type ProviderAccount,
  type ProviderBalance,
  type ProviderContext,
  type ProviderGrant,
  type ProviderPaymentInput,
  type ProviderPaymentStatus,
  type ProviderRecipient,
  type ProviderTransaction,
  type SubmissionResult,
} from "@fintwin/contracts";

export interface ObpProviderConfig {
  baseUrl: string;
  apiToken: string;
  apiVersion: string;
  timeoutMs: number;
}

/**
 * Narrow HTTP adapter for a separately deployed OBP instance.
 * It is intentionally disabled for product use until its fixture contract and
 * ambiguous-payment behavior are implemented against a pinned OBP revision.
 */
export class ObpProvider implements OpenBankingProvider {
  constructor(private readonly config: ObpProviderConfig) {}

  createAuthorizationSession(_input: {
    userRef: string;
    requestedScopes: string[];
    callbackUrl: string;
    state: string;
  }): Promise<AuthorizationSession> {
    return this.notReady("OBP authorization mapping has not passed the adoption gate");
  }

  exchangeAuthorizationCode(_input: {
    externalSessionId: string;
    code: string;
    callbackUrl: string;
  }): Promise<ProviderGrant> {
    return this.notReady("OBP token exchange has not passed the adoption gate");
  }

  revokeGrant(_context: ProviderContext): Promise<void> {
    return this.notReady("OBP grant revocation has not passed the adoption gate");
  }

  listAccounts(_context: ProviderContext, _cursor?: string): Promise<Page<ProviderAccount>> {
    return this.notReady("OBP account normalization has not passed contract tests");
  }

  listBalances(_context: ProviderContext): Promise<ProviderBalance[]> {
    return this.notReady("OBP balance normalization has not passed contract tests");
  }

  listTransactions(
    _context: ProviderContext,
    _providerAccountId: string,
    _cursor?: string,
  ): Promise<Page<ProviderTransaction>> {
    return this.notReady("OBP transaction revision mapping has not passed contract tests");
  }

  listRecipients(_context: ProviderContext): Promise<ProviderRecipient[]> {
    return this.notReady("OBP recipient mapping has not passed contract tests");
  }

  submitPayment(_input: ProviderPaymentInput, _providerIdempotencyKey: string): Promise<SubmissionResult> {
    return this.notReady("OBP payment submission is disabled until idempotency and timeout reconciliation pass");
  }

  getPaymentStatus(_providerReference: string): Promise<ProviderPaymentStatus> {
    return this.notReady("OBP payment reconciliation has not passed contract tests");
  }

  private async notReady<T>(message: string): Promise<T> {
    // Touch configuration validation here so an accidentally blank/private target cannot be enabled silently.
    if (!this.config.baseUrl.startsWith("https://") && !this.config.baseUrl.startsWith("http://localhost")) {
      throw new ProviderError("PERMANENT_REJECTION", "OBP base URL must use HTTPS outside local development");
    }
    throw new ProviderError("NOT_SUPPORTED", message);
  }
}
