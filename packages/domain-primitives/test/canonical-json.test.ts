import { describe, expect, it } from "vitest";
import { canonicalJson, sha256Digest } from "../src/canonical-json.js";

describe("canonicalJson", () => {
  it("sorts object keys recursively", () => {
    expect(canonicalJson({ z: 1, a: { y: true, b: "x" } })).toBe('{"a":{"b":"x","y":true},"z":1}');
  });

  it("produces a stable tagged digest", () => {
    expect(sha256Digest({ amount: "12500", currency: "PKR" })).toMatch(/^sha256:[a-f0-9]{64}$/);
  });
});
