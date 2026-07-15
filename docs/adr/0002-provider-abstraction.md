# ADR-0002: Provider abstraction before OBP

Status: accepted, 2026-07-15.

`OpenBankingProvider` is the stable product dependency. `MockProvider` ships first. OBP remains a separately deployed, private adapter target and is enabled only after revision, license, exposure, authentication, resilience, and contract gates pass.
