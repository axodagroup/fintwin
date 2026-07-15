import { ArgumentsHost, Catch, HttpException, HttpStatus, type ExceptionFilter } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { ProblemDetails } from "@fintwin/contracts";

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<FastifyReply>();
    const request = host.switchToHttp().getRequest<FastifyRequest>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const correlationId = String(request.headers["x-correlation-id"] ?? request.id);
    const safeDetail = status >= 500 ? "The server could not complete the request." : messageOf(exception);
    const body: ProblemDetails = {
      type: `https://api.finpilot.example/problems/${status}`,
      title: HttpStatus[status] ?? "Request failed",
      status,
      code: `FINPILOT-${status}`,
      detail: safeDetail,
      correlationId,
    };
    void response.status(status).type("application/problem+json").send(body);
  }
}

function messageOf(exception: unknown): string {
  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    if (typeof response === "string") return response;
    if (typeof response === "object" && response && "message" in response) {
      const message = (response as { message: unknown }).message;
      return Array.isArray(message) ? message.join("; ") : String(message);
    }
  }
  return "Request failed.";
}
