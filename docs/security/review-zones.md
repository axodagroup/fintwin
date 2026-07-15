# Human review zones

The following paths require a second human reviewer and targeted evidence before merge:

- Payments and executor: state/property tests, concurrent confirmation, idempotency, fencing, unknown submission, reconciliation.
- Security and session code: threat note, ownership and negative tests, key/secret handling.
- Prisma migrations: SQL review, lock/index impact, forward/rollback plan, backup note.
- Provider adapters: fixture contract, malformed response, replay, rate limit, and timeout mapping.
- AI tool schemas and prompts: prompt injection, numerical grounding, tool-selection, and refusal evaluation.
- Infrastructure/deploy: network exposure, secret scan, immutable image digest, and rollback evidence.

Agents may propose changes and run checks. They may not approve, merge, deploy production, rotate secrets, or weaken branch protection.
