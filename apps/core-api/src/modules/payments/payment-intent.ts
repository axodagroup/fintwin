import type { CanonicalPaymentDetails, PaymentState } from "@fintwin/contracts";

export interface PaymentIntent {
  readonly id: string;
  readonly version: number;
  readonly state: PaymentState;
  readonly details: CanonicalPaymentDetails;
  readonly detailsDigest: string;
  readonly presentationDigest: string | null;
  readonly challengeId: string | null;
  readonly approvalArtifactId: string | null;
}

const transitions: Readonly<Record<PaymentState, readonly PaymentState[]>> = {
  DRAFT: ["PRESENTED", "CANCELLED", "EXPIRED"],
  PRESENTED: ["CHALLENGE_PENDING", "DRAFT", "CANCELLED", "EXPIRED"],
  CHALLENGE_PENDING: ["AUTHORIZED", "DRAFT", "CANCELLED", "EXPIRED"],
  AUTHORIZED: ["SUBMITTING", "CANCELLED"],
  SUBMITTING: ["ACCEPTED", "FAILED", "SUBMISSION_UNKNOWN"],
  SUBMISSION_UNKNOWN: ["ACCEPTED", "FAILED"],
  ACCEPTED: ["SETTLED", "FAILED"],
  SETTLED: ["REVERSED"],
  FAILED: [],
  REVERSED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export function transitionPayment(intent: PaymentIntent, next: PaymentState): PaymentIntent {
  if (!transitions[intent.state].includes(next)) {
    throw new Error(`Illegal payment transition: ${intent.state} -> ${next}`);
  }
  return { ...intent, state: next };
}

export function editPaymentDraft(
  intent: PaymentIntent,
  details: CanonicalPaymentDetails,
  detailsDigest: string,
): PaymentIntent {
  if (!["DRAFT", "PRESENTED", "CHALLENGE_PENDING"].includes(intent.state)) {
    throw new Error(`Payment details cannot be edited in state ${intent.state}`);
  }
  if (details.intentVersion !== intent.version + 1) {
    throw new Error("A material edit must create exactly one new intent version");
  }
  return {
    ...intent,
    version: details.intentVersion,
    state: "DRAFT",
    details,
    detailsDigest,
    presentationDigest: null,
    challengeId: null,
    approvalArtifactId: null,
  };
}

export function authorizePayment(
  intent: PaymentIntent,
  evidence: {
    userId: string;
    paymentIntentId: string;
    intentVersion: number;
    canonicalDetailsDigest: string;
    challengeId: string;
    approvalArtifactId: string;
    artifactVerified: boolean;
    artifactConsumed: boolean;
    deviceOrSessionRef: string;
    expectedDeviceOrSessionRef: string;
    authMethod: "webauthn" | "otp" | "bank_sca";
    expectedAuthMethod: "webauthn" | "otp" | "bank_sca";
    nonceValid: boolean;
    notExpired: boolean;
    consentActive: boolean;
    riskPolicyPassed: boolean;
  },
): PaymentIntent {
  if (intent.state !== "CHALLENGE_PENDING") throw new Error("Payment is not awaiting a challenge");
  if (
    !evidence.artifactVerified ||
    evidence.artifactConsumed ||
    !evidence.nonceValid ||
    !evidence.notExpired ||
    !evidence.consentActive ||
    !evidence.riskPolicyPassed
  ) {
    throw new Error("Approval artifact is invalid, used, expired, or blocked by policy");
  }
  if (
    evidence.userId !== intent.details.userId ||
    evidence.paymentIntentId !== intent.id ||
    evidence.intentVersion !== intent.version ||
    evidence.canonicalDetailsDigest !== intent.detailsDigest ||
    evidence.challengeId !== intent.challengeId ||
    evidence.deviceOrSessionRef !== evidence.expectedDeviceOrSessionRef ||
    evidence.authMethod !== evidence.expectedAuthMethod
  ) {
    throw new Error("Approval artifact is not bound to this payment intent version");
  }
  return { ...intent, state: "AUTHORIZED", approvalArtifactId: evidence.approvalArtifactId };
}
