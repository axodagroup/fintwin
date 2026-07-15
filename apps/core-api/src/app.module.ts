import { Module } from "@nestjs/common";
import { HealthController } from "./platform/health.controller.js";
import { PaymentsModule } from "./modules/payments/payments.module.js";

@Module({
  imports: [PaymentsModule],
  controllers: [HealthController],
})
export class AppModule {}
