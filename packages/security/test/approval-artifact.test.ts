import { describe, expect, it } from "vitest";
import { LocalHmacApprovalSigner, type ApprovalArtifactClaims } from "../src/approval-artifact.js";

const future = new Date(Date.now() + 60_000).toISOString();
const claims: ApprovalArtifactClaims = {
  artifactId: "apr_1",
  userId: "usr_1",
  paymentIntentId: "pay_1",
  intentVersion: 1,
  canonicalDetailsDigest: "sha256:abc",
  challengeId: "chl_1",
  authMethod: "webauthn",
  deviceOrSessionRef: "session_1",
  nonce: "single-use",
  issuedAt: new Date().toISOString(),
  expiresAt: future,
  keyVersion: "local-v1",
};

describe("approval artifacts", () => {
  it("detects material detail tampering", async () => {
    const signer = new LocalHmacApprovalSigner(Buffer.alloc(32, 7), "local-v1");
    const signed = await signer.sign(claims);
    expect(await signer.verify(signed)).toBe(true);
    expect(await signer.verify({ ...signed, canonicalDetailsDigest: "sha256:changed" })).toBe(false);
  });
});
