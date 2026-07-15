# ADR-0001: Modular TypeScript core

Status: accepted, 2026-07-15.

FinPilot uses a NestJS/Fastify modular monolith. Modules expose application use cases and ports; controllers do not access Prisma directly and modules do not read each other's tables. Extraction to a service requires a measured security, scale, cost, or ownership boundary.
