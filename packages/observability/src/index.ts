const sensitiveKey = /token|secret|password|pin|otp|account.?number|authorization|transcript|audio/i;

export function redactTelemetry(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [key, sensitiveKey.test(key) ? "[REDACTED]" : redactValue(value)]),
  );
}

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === "object") return redactTelemetry(value as Record<string, unknown>);
  return value;
}
