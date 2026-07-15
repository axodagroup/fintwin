import type { OpenBankingProvider, PaymentCommand, ProviderPaymentInput, SubmissionResult } from "@fintwin/contracts";

export interface ClaimedPaymentCommand {
  command: PaymentCommand;
  executorFence: bigint;
  providerName: string;
  providerInput: ProviderPaymentInput;
}

export interface PaymentCommandRepository {
  claimNext(executorId: string): Promise<ClaimedPaymentCommand | null>;
  markSubmitting(commandId: string, fence: bigint, requestDigest: string): Promise<void>;
  recordOutcome(commandId: string, fence: bigint, result: SubmissionResult): Promise<void>;
  recordPreSendFailure(commandId: string, fence: bigint, safeCode: string): Promise<void>;
}

export class PaymentExecutor {
  constructor(
    private readonly executorId: string,
    private readonly repository: PaymentCommandRepository,
    private readonly providers: ReadonlyMap<string, OpenBankingProvider>,
  ) {}

  async runOnce(): Promise<boolean> {
    const claim = await this.repository.claimNext(this.executorId);
    if (!claim) return false;

    const provider = this.providers.get(claim.providerName);
    if (!provider) {
      await this.repository.recordPreSendFailure(claim.command.commandId, claim.executorFence, "PROVIDER_NOT_CONFIGURED");
      return true;
    }

    // The request digest is bound before the network call. Repository updates must reject stale fences.
    await this.repository.markSubmitting(
      claim.command.commandId,
      claim.executorFence,
      claim.command.canonicalDetailsDigest,
    );
    const result = await provider.submitPayment(
      claim.providerInput,
      claim.command.providerIdempotencyKey,
    );
    await this.repository.recordOutcome(claim.command.commandId, claim.executorFence, result);
    return true;
  }
}
