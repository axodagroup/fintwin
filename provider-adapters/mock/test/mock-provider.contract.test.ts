import { describe, expect, it } from "vitest";
import type { ProviderContext, ProviderPaymentInput } from "@fintwin/contracts";
import { MockProvider } from "../src/mock-provider.js";

const context: ProviderContext = { connectionId: "conn_1", providerGrantRef: "grant_1" };
const payment: ProviderPaymentInput = {
  paymentIntentId: "pay_1",
  intentVersion: 1,
  sourceProviderAccountId: "ubl_account_1",
  providerRecipientId: "mock_recipient_lesco",
  amountMinor: "12500",
  currency: "PKR",
  purpose: "Electricity bill",
};

describe("OpenBankingProvider contract: MockProvider", () => {
  it("paginates all five institutions", async () => {
    const provider = new MockProvider();
    const first = await provider.listAccounts(context);
    const second = await provider.listAccounts(context, first.nextCursor!);
    const third = await provider.listAccounts(context, second.nextCursor!);
    expect([...first.items, ...second.items, ...third.items]).toHaveLength(5);
    expect(third.nextCursor).toBeNull();
  });

  it("deduplicates submission by the provider idempotency key", async () => {
    const provider = new MockProvider();
    const first = await provider.submitPayment(payment, "stable-key");
    const second = await provider.submitPayment({ ...payment, amountMinor: "99999" }, "stable-key");
    expect(second).toEqual(first);
  });

  it("persists an ambiguous outcome instead of later pretending it is a new request", async () => {
    const provider = new MockProvider();
    provider.setAmbiguousTimeout(true);
    const first = await provider.submitPayment(payment, "unknown-key");
    provider.setAmbiguousTimeout(false);
    const second = await provider.submitPayment(payment, "unknown-key");
    expect(first).toEqual({ outcome: "SUBMISSION_UNKNOWN", reconciliationKey: "unknown-key" });
    expect(second).toEqual(first);
  });
});
