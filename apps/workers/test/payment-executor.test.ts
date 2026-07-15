import { describe, expect, it, vi } from "vitest";
import type { OpenBankingProvider, PaymentCommand, ProviderPaymentInput } from "@fintwin/contracts";
import { MockProvider } from "@fintwin/provider-mock";
import { PaymentExecutor, type PaymentCommandRepository } from "../src/payment-executor.js";

const command: PaymentCommand = {
  commandId: "cmd_1",
  paymentIntentId: "pay_1",
  intentVersion: 1,
  approvalArtifactId: "apr_1",
  canonicalDetailsDigest: "sha256:details",
  providerIdempotencyKey: "payment-pay_1-v1",
  authorizedAt: "2026-07-15T12:00:00Z",
};
const providerInput: ProviderPaymentInput = {
  paymentIntentId: "pay_1",
  intentVersion: 1,
  sourceProviderAccountId: "ubl_account_1",
  providerRecipientId: "mock_recipient_lesco",
  amountMinor: "12500",
  currency: "PKR",
  purpose: "Electricity bill",
};

describe("PaymentExecutor", () => {
  it("is the single component that invokes provider submission with the stable key", async () => {
    const provider = new MockProvider();
    const submit = vi.spyOn(provider, "submitPayment");
    const repository: PaymentCommandRepository = {
      claimNext: vi.fn().mockResolvedValue({ command, executorFence: 7n, providerName: "mock", providerInput }),
      markSubmitting: vi.fn().mockResolvedValue(undefined),
      recordOutcome: vi.fn().mockResolvedValue(undefined),
      recordPreSendFailure: vi.fn().mockResolvedValue(undefined),
    };
    const providers = new Map<string, OpenBankingProvider>([["mock", provider]]);
    await new PaymentExecutor("executor-1", repository, providers).runOnce();
    expect(submit).toHaveBeenCalledOnce();
    expect(submit).toHaveBeenCalledWith(providerInput, "payment-pay_1-v1");
    expect(repository.recordOutcome).toHaveBeenCalledWith("cmd_1", 7n, expect.objectContaining({ outcome: "ACCEPTED" }));
  });
});
