export const paymentStates = [
  "DRAFT",
  "PRESENTED",
  "CHALLENGE_PENDING",
  "AUTHORIZED",
  "SUBMITTING",
  "SUBMISSION_UNKNOWN",
  "ACCEPTED",
  "SETTLED",
  "FAILED",
  "REVERSED",
  "CANCELLED",
  "EXPIRED",
] as const;

export type PaymentState = (typeof paymentStates)[number];

export interface CanonicalPaymentDetails {
  userId: string;
  paymentIntentId: string;
  intentVersion: number;
  sourceAccountId: string;
  recipientId: string;
  amountMinor: string;
  currency: string;
  feeMinor: string;
  purpose: string | null;
  scheduledFor: string | null;
  rail: string;
  expiresAt: string;
  presentationPayloadVersion: number;
}

export interface PaymentCommand {
  commandId: string;
  paymentIntentId: string;
  intentVersion: number;
  approvalArtifactId: string;
  canonicalDetailsDigest: string;
  providerIdempotencyKey: string;
  authorizedAt: string;
}
