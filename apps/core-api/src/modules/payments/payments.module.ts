import { Module } from "@nestjs/common";

// Payment HTTP routes remain closed until OIDC/BFF ownership, PostgreSQL repositories,
// atomic artifact consumption, and idempotency middleware are wired and tested.
@Module({})
export class PaymentsModule {}
