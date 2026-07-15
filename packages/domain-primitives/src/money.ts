const currencyPattern = /^[A-Z]{3}$/;

export class Money {
  private constructor(
    public readonly minor: bigint,
    public readonly currency: string,
  ) {}

  static of(minor: bigint | string, currency: string): Money {
    const normalizedCurrency = currency.toUpperCase();
    if (!currencyPattern.test(normalizedCurrency)) {
      throw new Error(`Invalid ISO 4217 currency: ${currency}`);
    }

    const value = typeof minor === "bigint" ? minor : BigInt(minor);
    if (value < -(2n ** 63n) || value > 2n ** 63n - 1n) {
      throw new Error("Money exceeds signed 64-bit minor-unit range");
    }
    return new Money(value, normalizedCurrency);
  }

  add(other: Money): Money {
    if (other.currency !== this.currency) {
      throw new Error("Cross-currency addition requires an explicit FX conversion");
    }
    return Money.of(this.minor + other.minor, this.currency);
  }

  toJSON(): { amountMinor: string; currency: string } {
    return { amountMinor: this.minor.toString(), currency: this.currency };
  }
}
