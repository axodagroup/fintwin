import { Controller, Get } from "@nestjs/common";

@Controller()
export class HealthController {
  @Get("/health")
  health(): { status: "ok"; service: string } {
    return { status: "ok", service: "finpilot-core-api" };
  }

  @Get("/meta/capabilities")
  capabilities(): Record<string, unknown> {
    return {
      product: "FinPilot",
      apiVersion: "v1",
      providerBoundary: "OpenBankingProvider",
      paymentSafety: {
        voiceCanAuthorize: false,
        aiCanAuthorize: false,
        aiCanSubmit: false,
        singleExecutor: true,
      },
    };
  }
}
