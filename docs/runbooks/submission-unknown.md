# Runbook: payment submission unknown

Trigger: a provider request may have been received but no authoritative outcome was returned.

1. Keep the intent in `SUBMISSION_UNKNOWN`. Do not create another command or idempotency key.
2. Preserve the submission attempt, request digest, stable provider key, fencing token, bytes-sent evidence, and timestamps.
3. Reconcile using the provider reference or the same stable idempotency key through the provider status operation.
4. Apply the result through the idempotent payment transition service; never mutate history.
5. Page immediately if duplicate detection fires, authorization evidence is incomplete, or unknown age exceeds the provider-specific SLO.
6. Notify the user that status is being confirmed; never call the payment failed or settled without provider evidence.
