# FinPilot architecture baseline

## Runtime boundaries

1. `core-api` owns identity projections, consent, normalized banking data, insights, recipients, payment intent state, and the transactional outbox.
2. `workers` owns asynchronous synchronization and the single payment executor. It cannot issue challenges or edit payment details.
3. `ai-voice` interprets language and invokes short-lived, allowlisted Core tools. It has no database access, provider credential access, or authorize/submit tool.
4. Provider adapters implement the FinPilot-owned `OpenBankingProvider` contract. `MockProvider` is the default; OBP is optional and replaceable.

Dependency direction is `transport -> application -> domain -> ports`; infrastructure implements ports. A module may not read another module's tables.

## FinPilot-owned modules

| Module | Owns | Forbidden |
| --- | --- | --- |
| Identity | profile link, devices, BFF sessions | provider credentials, biometric templates |
| Connections | data grants, provider grant projection, sync state | normalized transactions, payment approval |
| Banking | accounts, balances, transaction revisions | provider mutation, payment submission |
| Insights | versioned features, forecasts, scores, evidence | free-form authorization, LLM-owned arithmetic |
| Payments | recipients, versioned intents, presentation, challenge, approval, transitions | ASR, provider token decryption |
| Executor | submission attempts, fencing, reconciliation | challenge issuance, intent editing, AI calls |
| AI/Voice | sessions, tool plans, response metadata | direct SQL, authorize/submit, authoritative math |

## Data rules

- PostgreSQL is authoritative; Redis and queues are disposable coordination infrastructure.
- Money is signed 64-bit minor units plus validated ISO 4217 currency.
- Native currencies are never summed without a versioned FX rate and as-of timestamp.
- Transactions are revisioned and may supersede pending items; reversals are explicit.
- State and outbox event are committed in one transaction. Consumers deduplicate by event ID.
- Provider tokens are envelope-encrypted references and are decrypted only in adapter/executor roles.

## Public API rules

- Product APIs use `/v1` and RFC 9457 problem details.
- High-risk mutations require an idempotency key bound to user, route, version, and canonical request hash.
- Unknown fields are rejected on consent, payment, and administrative commands.
- Ownership comes from the authenticated session, never a client-supplied `user_id`.
- Financial responses include freshness, data-as-of, and missing-data warnings.

## Safety review zones

Changes under payments, security, provider adapters, Prisma migrations, AI tool schemas, infrastructure, and deployment require a second human reviewer plus negative tests. No agent is authorized to merge or deploy production.
