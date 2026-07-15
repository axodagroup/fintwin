# OBP provider adapter

This adapter is a quarantine boundary, not a copy of the OBP application. It remains fail-closed until a pinned OBP revision passes authorization, account, balance, transaction-revision, recipient, payment-idempotency, malformed-response, replay, and ambiguous-timeout contract fixtures.

Only the required northbound paths may be reachable from this adapter's private runtime. OBP dynamic, management, entitlement, resource-doc, and administrative endpoints must not be exposed through FinPilot.
