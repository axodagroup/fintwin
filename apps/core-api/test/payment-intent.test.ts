import { describe, expect, it } from "vitest";
import type { CanonicalPaymentDetails } from "@fintwin/contracts";
import { authorizePayment, editPaymentDraft, transitionPayment, type PaymentIntent } from "../src/modules/payments/payment-intent.js";

const details: CanonicalPaymentDetails = {
  userId: "usr_1",
  paymentIntentId: "pay_1",
  intentVersion: 1,
  sourceAccountId: "acc_1",
  recipientId: "rcp_1",
  amountMinor: "12500",
  currency: "PKR",
  feeMinor: "0",
  purpose: "Electricity bill",
  scheduledFor: null,
  rail: "MOCK",
  expiresAt: "2026-07-15T13:00:00Z",
  presentationPayloadVersion: 1,
};

const draft: PaymentIntent = {
  id: "pay_1",
  version: 1,
  state: "DRAFT",
  details,
  detailsDigest: "sha256:v1",
  presentationDigest: null,
  challengeId: null,
  approvalArtifactId: null,
};

describe("payment safety state model", () => {
  it("has no draft-to-submit or voice authorization path", () => {
    expect(() => transitionPayment(draft, "SUBMITTING")).toThrow(/Illegal payment transition/);
    expect(() => transitionPayment(draft, "AUTHORIZED")).toThrow(/Illegal payment transition/);
  });

  it("invalidates presentation and challenge after a material edit", () => {
    const challenged: PaymentIntent = { ...draft, state: "CHALLENGE_PENDING", presentationDigest: "p1", challengeId: "chl_1" };
    const updated = editPaymentDraft(challenged, { ...details, intentVersion: 2, amountMinor: "13000" }, "sha256:v2");
    expect(updated).toMatchObject({ version: 2, state: "DRAFT", presentationDigest: null, challengeId: null });
  });

  it("binds authorization to exact user, intent, version, digest and challenge", () => {
    const challenged: PaymentIntent = { ...draft, state: "CHALLENGE_PENDING", presentationDigest: "p1", challengeId: "chl_1" };
    const baseEvidence = {
      userId: "usr_1",
      paymentIntentId: "pay_1",
      intentVersion: 1,
      canonicalDetailsDigest: "sha256:v1",
      challengeId: "chl_1",
      approvalArtifactId: "apr_1",
      artifactVerified: true,
      artifactConsumed: false,
      deviceOrSessionRef: "session_1",
      expectedDeviceOrSessionRef: "session_1",
      authMethod: "webauthn" as const,
      expectedAuthMethod: "webauthn" as const,
      nonceValid: true,
      notExpired: true,
      consentActive: true,
      riskPolicyPassed: true,
    };
    expect(authorizePayment(challenged, baseEvidence).state).toBe("AUTHORIZED");
    expect(() => authorizePayment(challenged, { ...baseEvidence, intentVersion: 2 })).toThrow(/not bound/);
    expect(() => authorizePayment(challenged, { ...baseEvidence, artifactConsumed: true })).toThrow(/invalid, used/);
    expect(() => authorizePayment(challenged, { ...baseEvidence, deviceOrSessionRef: "voice_session" })).toThrow(/not bound/);
    expect(() => authorizePayment(challenged, { ...baseEvidence, consentActive: false })).toThrow(/blocked by policy/);
  });
});
