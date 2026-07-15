# Implementation plan

The repository currently completes phase 0 and the structural part of phase 1. Later phases must be delivered as narrow vertical slices.

| Phase | Deliverable | Exit condition |
| --- | --- | --- |
| 0 | contracts, ownership, Money, payment invariants, repository controls | unit tests and architecture review pass |
| 1 | local Core, AI, workers, PostgreSQL, Redis, MockProvider | health checks pass; telemetry is redacted |
| 2 | managed OIDC BFF session and local data grant | IDOR and CSRF negative tests pass |
| 3 | provider connection callback and MockProvider | five institutions pass one contract suite |
| 4 | normalized accounts, balances, transaction revisions, sync worker | resync is idempotent and freshness is visible |
| 5 | deterministic categories, recurring, score, forecast, anomaly | every claim includes version, evidence, coverage, and freshness |
| 6 | typed AI read tools | injection, outage, and numeric-grounding evaluations pass |
| 7 | voice read-only and payment draft | exact read-back and low-confidence clarification pass |
| 8 | presentation, challenge, signed approval artifact | all authorization negative/property tests pass |
| 9 | single payment executor and reconciliation | concurrency and ambiguous-timeout tests show no duplicates |

Real data and real money remain blocked until provider certification, penetration testing, backup/restore evidence, and launch-market regulatory review are complete.
