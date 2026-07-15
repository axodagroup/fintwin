import { describe, expect, it } from "vitest";
import { Money } from "../src/money.js";

describe("Money", () => {
  it("stores exact minor units", () => {
    expect(Money.of("12500", "pkr").toJSON()).toEqual({ amountMinor: "12500", currency: "PKR" });
  });

  it("refuses implicit cross-currency totals", () => {
    expect(() => Money.of(100n, "PKR").add(Money.of(1n, "USD"))).toThrow(/FX conversion/);
  });
});
