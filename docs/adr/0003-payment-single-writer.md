# ADR-0003: Single payment writer

Status: accepted, 2026-07-15.

The Core Payments module alone may verify approval and record `AUTHORIZED` with an outbox command. The Payment Executor alone may call `submitPayment`. Approval is bound to canonical details, intent version, user, session/device, challenge, nonce, method, and TTL and is consumed once. Ambiguous submission becomes `SUBMISSION_UNKNOWN` and is reconciled without a blind retry.
