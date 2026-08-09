import { logRequest, ok, requestContext } from "@/lib/api";
import { generateTelemetry } from "@/lib/telemetry";

export async function GET(request: Request) {
  const context = requestContext(request);
  const data = { points: generateTelemetry("live-api", 36), window: "3h", synthetic: true };
  logRequest("telemetry.queried", context, { points: data.points.length });
  return ok(data, context);
}
