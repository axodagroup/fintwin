import { describe, expect, it } from "vitest";
import { redactTelemetry } from "../src/index.js";

describe("telemetry redaction", () => {
  it("redacts sensitive values recursively", () => {
    expect(redactTelemetry({
      route: "/v1/accounts",
      nested: { accessToken: "secret", rows: [{ accountNumber: "1234", amountMinor: "100" }] },
    })).toEqual({
      route: "/v1/accounts",
      nested: { accessToken: "[REDACTED]", rows: [{ accountNumber: "[REDACTED]", amountMinor: "100" }] },
    });
  });
});
