import { createHmac, timingSafeEqual } from "node:crypto";
import { canonicalJson } from "@fintwin/domain-primitives";

export interface ApprovalArtifactClaims {
  artifactId: string;
  userId: string;
  paymentIntentId: string;
  intentVersion: number;
  canonicalDetailsDigest: string;
  challengeId: string;
  authMethod: "webauthn" | "otp" | "bank_sca";
  deviceOrSessionRef: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
  keyVersion: string;
}

export interface SignedApprovalArtifact extends ApprovalArtifactClaims {
  signature: string;
}

export interface ApprovalSigner {
  sign(claims: ApprovalArtifactClaims): Promise<SignedApprovalArtifact>;
  verify(artifact: SignedApprovalArtifact): Promise<boolean>;
}

export class LocalHmacApprovalSigner implements ApprovalSigner {
  constructor(
    private readonly key: Buffer,
    private readonly keyVersion: string,
  ) {
    if (key.byteLength < 32) throw new Error("Local approval signing key must be at least 32 bytes");
  }

  async sign(claims: ApprovalArtifactClaims): Promise<SignedApprovalArtifact> {
    if (claims.keyVersion !== this.keyVersion) throw new Error("Approval key version mismatch");
    return { ...claims, signature: this.mac(claims) };
  }

  async verify(artifact: SignedApprovalArtifact): Promise<boolean> {
    if (artifact.keyVersion !== this.keyVersion || new Date(artifact.expiresAt).getTime() <= Date.now()) return false;
    const { signature, ...claims } = artifact;
    const expected = Buffer.from(this.mac(claims), "base64url");
    const actual = Buffer.from(signature, "base64url");
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private mac(claims: ApprovalArtifactClaims): string {
    return createHmac("sha256", this.key)
      .update(canonicalJson(claims as unknown as Record<string, string | number>), "utf8")
      .digest("base64url");
  }
}
