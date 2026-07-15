# FinPilot backend

FinPilot is an AI-assisted Open Banking product. This repository is the clean backend foundation defined by the FinPilot Backend Architecture v2.0: a TypeScript modular monolith, a separate AI/voice process, asynchronous workers, PostgreSQL, and replaceable banking providers.

The previous Open Bank Project Scala monolith has been removed from the active build. OBP is now an optional external provider behind `OpenBankingProvider`; product code never imports OBP internals or reads its database.

## Non-negotiable payment boundary

- AI and voice may read typed financial data and create a `DRAFT` only.
- Voice is not authentication. Spoken approval never changes payment state.
- A trusted UI must present exact source account, recipient, amount, currency, fee, schedule, purpose, and expiry.
- Only the Payments module may verify a signed, single-use approval artifact and record `AUTHORIZED`.
- Only the Payment Executor may call a provider's `submitPayment` operation.
- Ambiguous provider timeouts become `SUBMISSION_UNKNOWN`; they are reconciled and never blindly retried.

## Repository map

```text
apps/core-api             NestJS + Fastify product API
apps/workers              payment executor and background jobs
apps/ai-voice             isolated FastAPI AI/voice boundary
packages/contracts        HTTP, event, provider and tool contracts
packages/domain-primitives money and canonicalization
packages/security         approval signing/verification ports
packages/observability    redaction-first telemetry helpers
provider-adapters/mock    deterministic sandbox provider
provider-adapters/obp     narrow external OBP HTTP adapter
prisma                    FinPilot-owned PostgreSQL model and migrations
docs                      ADRs, runbooks and architecture controls
```

## Local verification

Requirements: Node.js 24+, npm 11+, Python 3.11+, and Docker for the full stack.

```bash
npm install
npm run check
python -m unittest discover -s apps/ai-voice/tests
docker compose up --build
```

The initial public surface deliberately contains only health and capability metadata. Identity/BFF, consent, and user-scoped repositories must be implemented before financial routes are exposed.

## Build order

Work follows the vertical slices in [the implementation plan](docs/implementation-plan.md). Payment, security, provider adapters, database migrations, and AI tool schemas are human-review zones.
